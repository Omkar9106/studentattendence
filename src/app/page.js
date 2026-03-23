"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { FiArrowRight, FiCheckCircle } from "react-icons/fi";

export default function LandingPage() {
  const router = useRouter();

  const [isHovered, setIsHovered] = useState(false);
  const features = [
    "Real-time attendance tracking",
    "Automated reports",
    "Seamless integration",
    "Secure & reliable"
  ];

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex flex-col items-center justify-center overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-white/5"
            style={{
              width: Math.random() * 300 + 100,
              height: Math.random() * 300 + 100,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              x: [0, (Math.random() - 0.5) * 50],
              y: [0, (Math.random() - 0.5) * 50],
              rotate: [0, 360],
            }}
            transition={{
              duration: 20 + Math.random() * 20,
              repeat: Infinity,
              repeatType: "reverse",
              ease: "easeInOut"
            }}
          />
        ))}
      </div>

      {/* Animated glowing circles */}
      <motion.div
        className="absolute w-[600px] h-[600px] bg-purple-500 rounded-full mix-blend-screen filter blur-3xl opacity-30 -top-20 -left-20"
        animate={{ 
          scale: [1, 1.1, 1],
          x: [0, 10, 0],
          y: [0, 10, 0]
        }}
        transition={{ 
          duration: 8, 
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      <motion.div
        className="absolute w-[600px] h-[600px] bg-blue-500 rounded-full mix-blend-screen filter blur-3xl opacity-30 top-40 -right-20"
        animate={{ 
          scale: [1, 1.15, 1],
          x: [0, -10, 0],
          y: [0, -10, 0]
        }}
        transition={{ 
          duration: 10, 
          repeat: Infinity, 
          delay: 1,
          ease: "easeInOut"
        }}
      />

      {/* Main content */}
      <motion.div
        className="relative z-10 text-center max-w-4xl px-6"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <motion.div 
          className="inline-block mb-6 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-sm font-medium"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          🚀 Now with AI-Powered Analytics
        </motion.div>

        <motion.h1
          className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold bg-gradient-to-r from-purple-400 via-pink-500 to-yellow-300 bg-clip-text text-transparent drop-shadow-lg leading-tight"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          Transform Attendance into <br className="hidden sm:block" /> 
          <motion.span 
            className="inline-block mt-1 sm:mt-2"
            animate={{
              backgroundPosition: ['0% center', '200% center'],
            }}
            transition={{
              duration: 5,
              ease: "linear",
              repeat: Infinity,
              repeatType: "reverse"
            }}
            style={{
              background: 'linear-gradient(90deg, #8b5cf6, #ec4899, #f59e0b, #8b5cf6)',
              backgroundSize: '200% auto',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              textFillColor: 'transparent',
            }}
          >
            a Seamless Experience
          </motion.span>
        </motion.h1>

        <motion.p
          className="text-gray-300 mt-4 sm:mt-6 text-base sm:text-lg lg:text-xl leading-relaxed max-w-2xl mx-auto px-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.8 }}
        >
          Smart, Fast, and Reliable — Manage your students and employees with elegance and accuracy.
        </motion.p>

        <motion.div 
          className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-2xl mx-auto px-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.8 }}
        >
          {features.map((feature, index) => (
            <motion.div 
              key={index}
              className="flex items-center gap-2 text-xs sm:text-sm text-gray-400 hover:text-white transition-colors"
              whileHover={{ scale: 1.05 }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 + (index * 0.1) }}
            >
              <FiCheckCircle className="text-green-400 flex-shrink-0" />
              <span className="truncate">{feature}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* Buttons */}
        <motion.div
          className="flex flex-col sm:flex-row justify-center gap-4 sm:gap-6 mt-8 sm:mt-12 px-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.8 }}
        >
          <motion.button
            onClick={() => router.push("/dashboard/login")}
            onHoverStart={() => setIsHovered(true)}
            onHoverEnd={() => setIsHovered(false)}
            className="group relative px-6 sm:px-8 py-3 sm:py-4 rounded-full bg-yellow-400 text-black font-semibold overflow-hidden transition-all duration-500 w-full sm:w-auto"
            initial={{ opacity: 0, x: -20 }}
            animate={{ 
              opacity: 1, 
              x: 0,
              background: [
                'linear-gradient(90deg, #fcd34d 0%, #fbbf24 100%)',
                'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)',
                'linear-gradient(90deg, #f59e0b 0%, #fcd34d 100%)',
              ],
              backgroundSize: '200% 200%',
            }}
            transition={{ 
              delay: 1.2,
              duration: 0.8,
              background: {
                duration: 8,
                repeat: Infinity,
                ease: "linear"
              }
            }}
            whileHover={{
              scale: 1.05,
              boxShadow: "0 10px 25px -5px rgba(245, 158, 11, 0.4), 0 10px 10px -5px rgba(245, 158, 11, 0.2)",
            }}
            whileTap={{ scale: 0.98 }}
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              Get Started
              <motion.span
                animate={{ x: isHovered ? 5 : 0 }}
                transition={{ duration: 0.3 }}
              >
                <FiArrowRight />
              </motion.span>
            </span>
            <motion.span 
              className="absolute inset-0 bg-white/10 rounded-full scale-0 group-hover:scale-100 transition-transform duration-500"
              initial={{ scale: 0 }}
            />
          </motion.button>

          <motion.button
            onClick={() => router.push("/dashboard/signup")}
            className="group relative px-6 sm:px-8 py-3 sm:py-4 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold overflow-hidden transition-all duration-500 w-full sm:w-auto"
            initial={{ opacity: 0, x: 20 }}
            animate={{ 
              opacity: 1, 
              x: 0,
              background: [
                'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)',
                'linear-gradient(90deg, #2563eb 0%, #1d4ed8 100%)',
                'linear-gradient(90deg, #1d4ed8 0%, #3b82f6 100%)',
              ],
              backgroundSize: '200% 200%',
            }}
            transition={{ 
              delay: 1.4,
              duration: 0.8,
              background: {
                duration: 8,
                repeat: Infinity,
                ease: "linear"
              }
            }}
            whileHover={{
              scale: 1.05,
              boxShadow: "0 10px 25px -5px rgba(59, 130, 246, 0.4), 0 10px 10px -5px rgba(59, 130, 246, 0.2)",
            }}
            whileTap={{ scale: 0.98 }}
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              Create Account
              <motion.span
                animate={{ x: isHovered ? 5 : 0 }}
                transition={{ duration: 0.3 }}
              >
                <FiArrowRight />
              </motion.span>
            </span>
            <motion.span 
              className="absolute inset-0 bg-white/10 rounded-full scale-0 group-hover:scale-100 transition-transform duration-500"
              initial={{ scale: 0 }}
            />
          </motion.button>
        </motion.div>
      </motion.div>

      {/* Footer */}
      <motion.footer
        className="absolute bottom-0 text-gray-500 text-xs sm:text-sm px-4 text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 0.6 }}
      >
        © {new Date().getFullYear()} AttendEase. All rights reserved.
      </motion.footer>
    </div>
  );
}
