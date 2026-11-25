import React from 'react';
import { useState, useEffect } from 'react';
import '../styles.css';

const Hero = () => {
  const [currentImage, setCurrentImage] = useState(0);
  
  const heroImages = [
    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=1600&q=80"
  ];
  
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % heroImages.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);
  
  return (
    <section className="relative h-[85vh] md:h-screen overflow-hidden">
      {/* Hero background with image carousel */}
      <div className="absolute inset-0 w-full h-full transition-opacity duration-1000 ease-in-out">
        {heroImages.map((image, index) => (
          <div 
            key={index}
            className={`absolute inset-0 w-full h-full bg-cover bg-center transition-opacity duration-1000 ${index === currentImage ? 'opacity-100' : 'opacity-0'}`}
            style={{ backgroundImage: `url(${image})` }}
          />
        ))}
        <div className="absolute inset-0 bg-black/20 mix-blend-multiply" />
      </div>
      
      {/* Hero content */}
      <div className="relative h-full flex flex-col justify-center px-6 md:px-12 max-w-7xl mx-auto pt-24">
        <div className="max-w-3xl">
          <span className="mb-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm text-white text-xs font-semibold tracking-wider uppercase ring-1 ring-white/20 animate-fade-in">
            Summer Collection 2023
          </span>
          
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tighter leading-tight text-white mb-6 animate-fade-up" style={{ animationDelay: '0.1s' }}>
            Premium Design <span className="bg-gradient-to-r from-indigo-300 to-violet-300 bg-clip-text text-transparent">Meets</span> Affordability
          </h1>
          
          <p className="text-lg text-white/80 max-w-2xl mb-8 leading-relaxed animate-fade-up" style={{ animationDelay: '0.2s' }}>
            Discover our handpicked collection of premium products at prices that delight. Shop now and experience quality like never before.
          </p>
          
          <div className="flex flex-wrap gap-4 animate-fade-up" style={{ animationDelay: '0.3s' }}>
            <button className="px-6 py-3.5 rounded-lg bg-white text-zinc-900 font-semibold hover:bg-white/90 hover:shadow-md active:scale-95 transition-all duration-200 flex items-center gap-2">
              Shop Now
              <i className="fa-solid fa-arrow-right text-sm" />
            </button>
            <button className="px-6 py-3.5 rounded-lg border-2 border-white/50 text-white font-semibold hover:bg-white/10 hover:border-white/80 hover:shadow-md active:scale-95 transition-all duration-200 flex items-center gap-2">
              Explore Collections
              <i className="fa-solid fa-chevron-down text-sm" />
            </button>
          </div>
        </div>
      </div>
      
      {/* Image indicators */}
      <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-2 md:gap-3">
        {heroImages.map((_, index) => (
          <button 
            key={index}
            onClick={() => setCurrentImage(index)}
            className={`w-2 h-2 md:w-3 md:h-3 rounded-full transition-all duration-300 ${index === currentImage ? 'bg-white w-8 md:w-10' : 'bg-white/40'}`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </section>
  );
};

export default Hero;
