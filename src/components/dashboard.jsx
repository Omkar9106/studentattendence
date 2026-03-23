"use client";

import React, { useState, useEffect, lazy, Suspense, useRef } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { LayoutDashboard, CheckSquare, Edit, User, Users, Clock, BookOpen, GraduationCap, Shield, Settings, Calendar, Award, UserCheck, School, Database, AlertTriangle, Menu, X, Bell } from "lucide-react";
import { collection, query, where, getDocs, doc, getDoc, setDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { debounce } from 'lodash';
import { useAuth } from "@/context/AuthContext";

// Lazy load components
const EditPage = lazy(() => import("./EditPage"));
const TakeAttendancePage = lazy(() => import("./TakeAttendancePage"));
const StudentDashboard = lazy(() => import("./StudentDashboard"));
const TeacherDashboard = lazy(() => import("./TeacherDashboard"));
const AdminDashboard = lazy(() => import("./AdminDashboard"));
const MarkAttendance = lazy(() => import("./MarkAttendance"));
const ProfilePage = lazy(() => import("./ProfilePage"));
const NotificationPanel = lazy(() => import("./NotificationPanel"));

const DashboardContent = ({ stats, setStats }) => {
  const [attendanceData, setAttendanceData] = useState([]);
  const [students, setStudents] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch all students data
  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'students'));
        const studentsMap = {};
        querySnapshot.forEach(doc => {
          const data = doc.data();
          // Use the document ID as the key and include it in the student data
          studentsMap[doc.id] = { ...data, id: doc.id };
        });
        console.log('Fetched students:', studentsMap);
        setStudents(studentsMap);
      } catch (error) {
        console.error('Error fetching students:', error);
      }
    };

    fetchStudents();
  }, []);

  // Filter students based on search
  const filteredStudents = Object.values(students).filter(student => {
    return student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
           student.rollNumber?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Memoize the stats calculation
  const calculatedStats = React.useMemo(() => {
    const totalStudents = filteredStudents.length;
    const presentCount = attendanceData.filter(record => record.status === 'present').length;
    
    return {
      totalStudents,
      presentToday: presentCount,
      attendanceRate: totalStudents > 0 
        ? `${Math.round((presentCount / totalStudents) * 100)}%` 
        : '0%'
    };
  }, [filteredStudents, attendanceData]);

  // Use a ref to track previous stats
  const prevStatsRef = useRef();

  // Update parent component with new stats when they change
  useEffect(() => {
    // Only update if stats have actually changed
    if (JSON.stringify(prevStatsRef.current) !== JSON.stringify(calculatedStats)) {
      setStats(calculatedStats);
      prevStatsRef.current = calculatedStats;
    }
  }, [calculatedStats, setStats]);

  // Track the last fetch time to prevent too frequent updates
  const lastFetchTimeRef = useRef(0);
  const isInitialMount = useRef(true);
  const debouncedFetchRef = useRef(
    debounce((isMounted, fetchData) => {
      if (isMounted.current) {
        fetchData();
      }
    }, 1000)
  );

  // Fetch all students and their attendance with real-time updates
  useEffect(() => {
    let isMounted = true;
    
    const fetchData = async () => {
      if (!isMounted) return;
      
      setIsLoading(true);
      
      try {
        // 1. Get all students once
        const studentsQuery = collection(db, 'students');
        const studentsSnapshot = await getDocs(studentsQuery);
        if (!isMounted) return;
        
        const studentsMap = {};
        const studentIds = [];
        
        studentsSnapshot.forEach(doc => {
          const data = doc.data();
          studentsMap[doc.id] = { 
            id: doc.id, 
            name: data.name || 'Unknown',
            rollNumber: data.rollNumber || data.rollNo || 'N/A',
            class: data.class || data.className || 'N/A',
            ...data
          };
          studentIds.push(doc.id);
        });
        
        setStudents(studentsMap);
        
        if (studentIds.length === 0) {
          setAttendanceData([]);
          setIsLoading(false);
          return;
        }
        
        // 2. Set up real-time listener for today's attendance
        const today = new Date().toISOString().split('T')[0];
        const q = query(
          collection(db, 'attendance'),
          where('date', '==', today)
        );
        
        // This will handle both initial load and real-time updates
        const unsubscribe = onSnapshot(q, async (querySnapshot) => {
          if (!isMounted) return;
          
          const attendanceMap = new Map();
          
          querySnapshot.forEach(doc => {
            const data = doc.data();
            const studentId = data.studentId;
            if (studentId) {
              attendanceMap.set(studentId, {
                id: doc.id,
                studentId,
                status: data.status || 'present', // Default to present since we're only storing present records
                timestamp: data.timestamp?.toDate() || new Date(),
                studentName: studentsMap[studentId]?.name || data.studentName || 'Unknown Student',
                rollNumber: studentsMap[studentId]?.rollNumber || data.rollNumber || 'N/A',
                class: studentsMap[studentId]?.class || data.class || 'N/A'
              });
            }
          });
          
          // Create a list of all students with their attendance status
          const attendanceList = studentIds.map(studentId => {
            return attendanceMap.get(studentId) || {
              id: studentId,
              studentId,
              status: 'absent',
              timestamp: null,
              studentName: studentsMap[studentId]?.name || 'Unknown Student',
              rollNumber: studentsMap[studentId]?.rollNumber || 'N/A',
              class: studentsMap[studentId]?.class || 'N/A'
            };
          });
          
          // Sort by student name for better UX
          attendanceList.sort((a, b) => 
            (a.studentName || '').localeCompare(b.studentName || '')
          );
          
          setAttendanceData(attendanceList);
          setIsLoading(false);
        });
        
        // Cleanup function
        return () => {
          unsubscribe();
        };
        
      } catch (error) {
        console.error('Error in data query:', error);
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
    
    // Initial data fetch
    fetchData();
    
    // Cleanup function
    return () => {
      isMounted = false;
      debouncedFetchRef.current.cancel();
    };

  }, []);

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const statsCards = [
    {
      title: "Total Students",
      value: Object.keys(filteredStudents).length,
      emoji: "👥",
      color: "bg-gradient-to-br from-blue-500 to-blue-600",
      animation: {
        rotate: [0, 10, -10, 0],
        scale: [1, 1.1, 1],
      },
      transition: {
        duration: 2,
        repeat: Infinity,
        ease: "easeInOut"
      }
    },
    {
      title: "Present Today",
      value: attendanceData.filter(record => record.status === 'present').length,
      emoji: "✅",
      color: "bg-gradient-to-br from-green-500 to-green-600",
      animation: {
        y: [0, -5, 0],
      },
      transition: {
        duration: 1.5,
        repeat: Infinity,
        ease: "easeInOut"
      }
    },
    {
      title: "Attendance Rate",
      value: Object.keys(students).length > 0 
        ? `${Math.round((attendanceData.filter(r => r.status === 'present').length / Object.keys(students).length) * 100)}%`
        : '0%',
      emoji: "📊",
      color: "bg-gradient-to-br from-purple-500 to-purple-600",
      animation: {
        rotate: [0, 5, -5, 0],
        scale: [1, 1.05, 1],
      },
      transition: {
        duration: 3,
        repeat: Infinity,
        ease: "easeInOut"
      }
    },
  ];

  return (
    <div className="p-6 w-full">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Dashboard Overview</h1>
        <div className="flex items-center gap-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search students..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <svg
              className="absolute left-3 top-2.5 h-5 w-5 text-gray-400"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Refreshing
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                </svg>
                Refresh
              </>
            )}
          </button>
        </div>
      </div>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statsCards.map((stat, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            className={`${stat.color} rounded-xl p-6 text-white shadow-lg`}
          >
            <div className="flex items-center justify-between">
              <motion.span 
                className="text-4xl"
                animate={stat.animation}
                transition={stat.transition}
              >
                {stat.emoji}
              </motion.span>
              <div>
                <p className="text-sm font-medium opacity-80">{stat.title}</p>
                <div className="text-3xl font-bold">{stat.value}</div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      
      {/* Recent Attendance */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">Recent Attendance</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Roll No</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Class</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {(() => {
                if (isLoading) {
                  return (
                    <tr>
                      <td colSpan="4" className="px-6 py-4 text-center">
                        <div className="flex justify-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
                        </div>
                      </td>
                    </tr>
                  );
                }
                
                if (attendanceData.length === 0) {
                  return (
                    <tr>
                      <td colSpan="4" className="px-6 py-4 text-center text-sm text-gray-500">
                        No attendance records found for {new Date().toLocaleDateString()}.
                      </td>
                    </tr>
                  );
                }
                
                return attendanceData.map((record) => {
                  // Try to find the student by ID in the students map
                  const student = Object.values(students).find(s => s.id === record.studentId) || {};
                  console.log('Rendering record:', { record, student, studentId: record.studentId });
                  
                  return (
                    <tr key={record.studentId}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <User className="h-5 w-5 text-blue-600" />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {record.studentName}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {record.rollNumber || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {record.class || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          record.status === 'present' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {record.status === 'present' ? 'Present' : 'Absent'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {record.timestamp ? new Date(record.timestamp).toLocaleTimeString() : 'N/A'}
                      </td>
                    </tr>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const LoadingSpinner = () => (
  <div className="flex items-center justify-center h-64">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
  </div>
);

const Dashboard = () => {
  const [currentView, setCurrentView] = useState("dashboard");
  const [userRole, setUserRole] = useState("student"); // Default to student
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [stats, setStats] = useState({
    totalStudents: 0,
    presentToday: 0,
    attendanceRate: "0%",
  });
  const { currentUser, loading } = useAuth();
  const router = useRouter();

  // Determine user role based on email or user data
  useEffect(() => {
    if (currentUser?.email) {
      console.log('Current user email:', currentUser.email);
      // Simple role determination - in a real app, this would come from user data
      if (currentUser.email.includes('admin')) {
        setUserRole('admin');
        console.log('User role set to: admin');
      } else if (currentUser.email.includes('teacher')) {
        setUserRole('teacher');
        console.log('User role set to: teacher');
      } else {
        setUserRole('student');
        console.log('User role set to: student');
      }
    }
  }, [currentUser]);

  // Detect mobile screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Close mobile menu when navigating
  const handleNavigation = (viewId) => {
    setCurrentView(viewId);
    if (isMobile) {
      setIsMobileMenuOpen(false);
    }
  };

  useEffect(() => {
    if (!loading && !currentUser) {
      router.push("/");
    }
  }, [currentUser, loading, router]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  const renderContent = () => {
    switch (currentView) {
      case "dashboard":
        if (userRole === 'student') {
          return (
            <Suspense fallback={<LoadingSpinner />}>
              <StudentDashboard studentData={{}} />
            </Suspense>
          );
        } else if (userRole === 'teacher') {
          return (
            <Suspense fallback={<LoadingSpinner />}>
              <TeacherDashboard />
            </Suspense>
          );
        } else if (userRole === 'admin') {
          return (
            <Suspense fallback={<LoadingSpinner />}>
              <AdminDashboard />
            </Suspense>
          );
        }
        return <DashboardContent stats={stats} setStats={setStats} />;
      case "take-attendance":
        return (
          <Suspense fallback={<LoadingSpinner />}>
            <TakeAttendancePage />
          </Suspense>
        );
      case "edit":
        return (
          <Suspense fallback={<LoadingSpinner />}>
            <EditPage />
          </Suspense>
        );
      case "mark-attendance":
        return (
          <Suspense fallback={<LoadingSpinner />}>
            <MarkAttendance />
          </Suspense>
        );
      case "attendance":
        if (userRole === 'student') {
          return (
            <Suspense fallback={<LoadingSpinner />}>
              <StudentDashboard studentData={{}} />
            </Suspense>
          );
        }
        break;
      case "profile":
        if (userRole === 'student') {
          return (
            <Suspense fallback={<LoadingSpinner />}>
              <ProfilePage />
            </Suspense>
          );
        }
        break;
      case "system":
        if (userRole === 'admin') {
          return (
            <Suspense fallback={<LoadingSpinner />}>
              <div className="p-6">
                <h2 className="text-2xl font-bold mb-4">System Settings</h2>
                <p>System settings page coming soon...</p>
              </div>
            </Suspense>
          );
        }
        break;
      case "analytics":
        if (userRole === 'admin') {
          return (
            <Suspense fallback={<LoadingSpinner />}>
              <div className="p-6">
                <h2 className="text-2xl font-bold mb-4">Analytics</h2>
                <p>Analytics page coming soon...</p>
              </div>
            </Suspense>
          );
        }
        break;
      default:
        if (userRole === 'student') {
          return (
            <Suspense fallback={<LoadingSpinner />}>
              <StudentDashboard studentData={{}} />
            </Suspense>
          );
        } else if (userRole === 'teacher') {
          return (
            <Suspense fallback={<LoadingSpinner />}>
              <TeacherDashboard />
            </Suspense>
          );
        } else if (userRole === 'admin') {
          return (
            <Suspense fallback={<LoadingSpinner />}>
              <AdminDashboard />
            </Suspense>
          );
        }
        return <DashboardContent stats={stats} setStats={setStats} />;
    }
  };

  const getSidebarItems = () => {
    const commonItems = [
      {
        id: "dashboard",
        label: "Dashboard",
        icon: <LayoutDashboard className="w-5 h-5" />
      }
    ];

    if (userRole === 'student') {
      return [
        ...commonItems,
        {
          id: "attendance",
          label: "My Attendance",
          icon: <Calendar className="w-5 h-5" />
        },
        {
          id: "profile",
          label: "Profile",
          icon: <User className="w-5 h-5" />
        }
      ];
    } else if (userRole === 'teacher') {
      return [
        ...commonItems,
        {
          id: "take-attendance",
          label: "Take Attendance",
          icon: <CheckSquare className="w-5 h-5" />
        },
        {
          id: "mark-attendance",
          label: "Mark Attendance",
          icon: <CheckSquare className="w-5 h-5" />
        },
        {
          id: "edit",
          label: "Manage Students",
          icon: <Edit className="w-5 h-5" />
        }
      ];
    } else if (userRole === 'admin') {
      return [
        ...commonItems,
        {
          id: "mark-attendance",
          label: "Mark Attendance",
          icon: <CheckSquare className="w-5 h-5" />
        },
        {
          id: "system",
          label: "System Settings",
          icon: <Settings className="w-5 h-5" />
        }
      ];
    }

    return commonItems;
  };

  const sidebarItems = getSidebarItems();

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Mobile Menu Overlay */}
      {isMobile && isMobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Sidebar (Slide-out) */}
      {isMobile && (
        <motion.div
          initial={{ x: -300 }}
          animate={{ x: isMobileMenuOpen ? 0 : -300 }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
          className="fixed inset-y-0 left-0 w-72 bg-white shadow-xl z-50 md:hidden"
        >
          <div className="flex items-center justify-between h-16 px-4 bg-gradient-to-r from-blue-600 to-indigo-600">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-blue-600" />
              </div>
              <h1 className="text-xl font-bold text-white">Attendance System</h1>
            </div>
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="text-white hover:bg-white/10 p-2 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          {/* User Role Badge */}
          <div className="px-4 py-3 border-b border-gray-200">
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${
                userRole === 'admin' ? 'bg-red-500' : 
                userRole === 'teacher' ? 'bg-green-500' : 'bg-blue-500'
              }`}></div>
              <span className="text-sm font-medium text-gray-600 capitalize">{userRole} Portal</span>
            </div>
            {/* Development Role Switcher */}
            <div className="mt-2">
              <select 
                value={userRole} 
                onChange={(e) => setUserRole(e.target.value)}
                className="text-xs px-2 py-1 border border-gray-300 rounded w-full"
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <nav className="mt-6">
            <div className="space-y-1">
              {sidebarItems.map((item) => (
                <motion.button
                  key={item.id}
                  onClick={() => handleNavigation(item.id)}
                  whileHover={{ scale: 1.02, x: 5 }}
                  whileTap={{ scale: 0.98 }}
                  className={`flex items-center w-full px-6 py-3 text-left transition-all duration-200 ${
                    currentView === item.id 
                      ? "bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-600 border-r-4 border-blue-600 font-medium" 
                      : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  {item.icon}
                  <span className="ml-3">{item.label}</span>
                </motion.button>
              ))}
            </div>
            
            <div className="absolute bottom-0 w-full p-4 border-t border-gray-200">
              <motion.button
                onClick={handleLogout}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center w-full px-6 py-3 text-left text-gray-700 hover:bg-red-50 hover:text-red-600 rounded-md transition-all duration-200"
              >
                <User className="w-5 h-5 mr-3" />
                Logout
              </motion.button>
            </div>
          </nav>
        </motion.div>
      )}

      {/* Desktop Sidebar */}
      {!isMobile && (
        <div className="fixed inset-y-0 left-0 w-64 bg-white shadow-lg z-40 hidden md:block">
          <div className="flex items-center justify-center h-16 px-4 bg-gradient-to-r from-blue-600 to-indigo-600">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-blue-600" />
              </div>
              <h1 className="text-xl font-bold text-white">Attendance System</h1>
            </div>
          </div>
          
          {/* User Role Badge */}
          <div className="px-4 py-3 border-b border-gray-200">
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${
                userRole === 'admin' ? 'bg-red-500' : 
                userRole === 'teacher' ? 'bg-green-500' : 'bg-blue-500'
              }`}></div>
              <span className="text-sm font-medium text-gray-600 capitalize">{userRole} Portal</span>
            </div>
            {/* Development Role Switcher */}
            <div className="mt-2">
              <select 
                value={userRole} 
                onChange={(e) => setUserRole(e.target.value)}
                className="text-xs px-2 py-1 border border-gray-300 rounded"
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <nav className="mt-6">
            <div className="space-y-1">
              {sidebarItems.map((item) => (
                <motion.button
                  key={item.id}
                  onClick={() => setCurrentView(item.id)}
                  whileHover={{ scale: 1.02, x: 5 }}
                  whileTap={{ scale: 0.98 }}
                  className={`flex items-center w-full px-6 py-3 text-left transition-all duration-200 ${
                    currentView === item.id 
                      ? "bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-600 border-r-4 border-blue-600 font-medium" 
                      : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  {item.icon}
                  <span className="ml-3">{item.label}</span>
                </motion.button>
              ))}
            </div>
            
            <div className="absolute bottom-0 w-full p-4 border-t border-gray-200">
              <motion.button
                onClick={handleLogout}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center w-full px-6 py-3 text-left text-gray-700 hover:bg-red-50 hover:text-red-600 rounded-md transition-all duration-200"
              >
                <User className="w-5 h-5 mr-3" />
                Logout
              </motion.button>
            </div>
          </nav>
        </div>
      )}

      {/* Main Content */}
      <div className={`${isMobile ? 'ml-0' : 'ml-64'} transition-all duration-300`}>
        {/* Mobile Header */}
        {isMobile && (
          <header className="bg-white shadow-sm sticky top-0 z-30">
            <div className="flex items-center justify-between h-16 px-4">
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setIsMobileMenuOpen(true)}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <Menu className="w-5 h-5 text-gray-700" />
                </button>
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center">
                    <GraduationCap className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-sm font-semibold text-gray-800">Attendance</span>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Suspense fallback={<div className="w-6 h-6"></div>}>
                  <NotificationPanel userRole={userRole} />
                </Suspense>
                <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold text-sm">
                  {currentUser?.email?.charAt(0).toUpperCase()}
                </div>
              </div>
            </div>
          </header>
        )}

        {/* Desktop Header */}
        {!isMobile && (
          <header className="bg-white shadow">
            <div className="flex items-center justify-between h-16 px-6">
              <div className="flex items-center">
                <span className="text-sm text-gray-700 mr-4">
                  {currentUser?.email}
                </span>
                <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
                  {currentUser?.email?.charAt(0).toUpperCase()}
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <Suspense fallback={<div className="w-6 h-6"></div>}>
                  <NotificationPanel userRole={userRole} />
                </Suspense>
              </div>
            </div>
          </header>
        )}

        {/* Main Content Area */}
        <main className={`${isMobile ? 'p-4' : 'p-6'}`}>
          <Suspense fallback={<LoadingSpinner />}>
            {renderContent()}
          </Suspense>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      {isMobile && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-30 md:hidden">
          <div className="flex justify-around py-2">
            {sidebarItems.slice(0, 4).map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavigation(item.id)}
                className={`flex flex-col items-center p-2 rounded-lg transition-colors ${
                  currentView === item.id 
                    ? "text-blue-600" 
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <div className="w-5 h-5">
                  {item.icon}
                </div>
                <span className="text-xs mt-1">{item.label}</span>
              </button>
            ))}
            <button
              onClick={handleLogout}
              className="flex flex-col items-center p-2 rounded-lg text-gray-500 hover:text-red-600 transition-colors"
            >
              <User className="w-5 h-5" />
              <span className="text-xs mt-1">Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
