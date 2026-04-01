import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';

export default function GreenBall() {
  const [lookX, setLookX] = useState(0);
  const [lookY, setLookY] = useState(0);
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    // Blinking logic
    const blinkInterval = setInterval(() => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 150);
    }, 3500);

    // Looking around logic
    const lookInterval = setInterval(() => {
      const directions = [-1.5, 0, 1.5];
      setLookX(directions[Math.floor(Math.random() * directions.length)]);
      setLookY((Math.random() - 0.5) * 1.5);
    }, 2000);

    return () => {
      clearInterval(blinkInterval);
      clearInterval(lookInterval);
    };
  }, []);

  return (
    <div className="relative w-6 h-6 rounded-full shrink-0 shadow-[0_3px_6px_rgba(0,0,0,0.4)]"
         style={{
           background: 'radial-gradient(circle at 35% 35%, #e4ff4d 0%, #a3c900 40%, #4a6600 100%)',
           boxShadow: 'inset -2px -2px 5px rgba(0,0,0,0.4), inset 2px 2px 4px rgba(255,255,255,0.6), 0 3px 6px rgba(0,0,0,0.4)'
         }}>
      {/* Face Container - moves to simulate looking */}
      <motion.div 
        className="absolute inset-0"
        animate={{ x: lookX, y: lookY }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      >
        {/* Eyes Container - pulled slightly upwards */}
        <div className="absolute top-[25%] left-0 w-full flex justify-center gap-1">
          {/* Left Eye - Solid Black */}
          <motion.div 
            className="w-1 h-1.5 bg-[#1a1a1a] rounded-full"
            animate={{ scaleY: isBlinking ? 0.1 : 1 }}
            transition={{ duration: 0.15 }}
            style={{ transform: 'rotate(-8deg)' }}
          />

          {/* Right Eye - Solid Black */}
          <motion.div 
            className="w-1 h-1.5 bg-[#1a1a1a] rounded-full"
            animate={{ scaleY: isBlinking ? 0.1 : 1 }}
            transition={{ duration: 0.15 }}
            style={{ transform: 'rotate(8deg)' }}
          />
        </div>

        {/* Mouth (Smile) */}
        <div className="absolute top-[55%] left-1/2 -translate-x-1/2 w-2.5 h-1 border-b-[1px] border-[#1a1a1a] rounded-b-full"></div>
      </motion.div>
    </div>
  );
}
