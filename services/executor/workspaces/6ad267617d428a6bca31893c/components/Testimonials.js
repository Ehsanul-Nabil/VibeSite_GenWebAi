import React from 'react';

const Testimonials = () => {
  return (
    <section id='testimonials' className='py-20 md:py-32 bg-zinc-50'>
      <div className='max-w-7xl mx-auto px-6 md:px-12'>
        <div className='text-center mb-16'>
          <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold ring-1 ring-indigo-100'>
            Trusted by Thousands
          </span>
          <h2 className='text-4xl font-bold tracking-tight mt-4 text-zinc-900'>
            What Our Customers Say
          </h2>
        </div>

        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
          <div className='bg-white border border-zinc-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-300 p-8'>
            <div className='flex items-center gap-2 mb-4'>
              {[...Array(5)].map((_, i) => (
                <i key={i} className='fa-solid fa-star text-yellow-400'></i>
              ))}
            </div>
            <blockquote className='text-lg font-medium text-zinc-800 mb-6'>
              "I've never experienced such seamless shopping! The quality exceeded my expectations."
            </blockquote>
            <div className='flex items-center gap-4'>
              <img
                src='https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=80'
                alt='Sarah Thompson'
                className='w-12 h-12 rounded-full object-cover'
              />
              <div>
                <p className='font-semibold text-zinc-900'>Sarah Thompson</p>
                <p className='text-sm text-zinc-500'>Fashion Blogger</p>
              </div>
            </div>
          </div>

          <div className='bg-white border border-zinc-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-300 p-8'>
            <div className='flex items-center gap-2 mb-4'>
              {[...Array(5)].map((_, i) => (
                <i key={i} className='fa-solid fa-star text-yellow-400'></i>
              ))}
            </div>
            <blockquote className='text-lg font-medium text-zinc-800 mb-6'>
              "Fast delivery and excellent customer service. Will definitely shop here again!"
            </blockquote>
            <div className='flex items-center gap-4'>
              <img
                src='https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80'
                alt='Michael Rodriguez'
                className='w-12 h-12 rounded-full object-cover'
              />
              <div>
                <p className='font-semibold text-zinc-900'>Michael Rodriguez</p>
                <p className='text-sm text-zinc-500'>Tech Entrepreneur</p>
              </div>
            </div>
          </div>

          <div className='bg-white border border-zinc-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-300 p-8'>
            <div className='flex items-center gap-2 mb-4'>
              {[...Array(5)].map((_, i) => (
                <i key={i} className='fa-solid fa-star text-yellow-400'></i>
              ))}
            </div>
            <blockquote className='text-lg font-medium text-zinc-800 mb-6'>
              "The quality of products is amazing, and the pricing is very competitive."
            </blockquote>
            <div className='flex items-center gap-4'>
              <img
                src='https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80'
                alt='Emily Johnson'
                className='w-12 h-12 rounded-full object-cover'
              />
              <div>
                <p className='font-semibold text-zinc-900'>Emily Johnson</p>
                <p className='text-sm text-zinc-500'>Interior Designer</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Testimonials;