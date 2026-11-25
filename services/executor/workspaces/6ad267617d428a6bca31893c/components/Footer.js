import React from 'react';

const Footer = () => {
  return (
    <footer className='bg-zinc-950 text-white'>
      <div className='max-w-7xl mx-auto px-6 md:px-12 py-20 md:py-24'>
        <div className='grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8'>
          <div className='col-span-2 md:col-span-4 lg:col-span-1'>
            <h3 className='text-xl font-bold mb-4'>Acme Store</h3>
            <p className='text-sm text-zinc-400 leading-relaxed'>
              Your destination for premium products and seamless shopping experience.
            </p>
          </div>

          <div>
            <h4 className='text-sm font-semibold uppercase tracking-wider text-zinc-400 mb-4'>
              Quick Links
            </h4>
            <ul className='space-y-3 text-sm'>
              <li><a href='#' className='text-zinc-300 hover:text-white transition-colors duration-150'>Home</a></li>
              <li><a href='#' className='text-zinc-300 hover:text-white transition-colors duration-150'>Shop</a></li>
              <li><a href='#' className='text-zinc-300 hover:text-white transition-colors duration-150'>About</a></li>
              <li><a href='#' className='text-zinc-300 hover:text-white transition-colors duration-150'>Contact</a></li>
            </ul>
          </div>

          <div>
            <h4 className='text-sm font-semibold uppercase tracking-wider text-zinc-400 mb-4'>
              Support
            </h4>
            <ul className='space-y-3 text-sm'>
              <li><a href='#' className='text-zinc-300 hover:text-white transition-colors duration-150'>FAQ</a></li>
              <li><a href='#' className='text-zinc-300 hover:text-white transition-colors duration-150'>Shipping</a></li>
              <li><a href='#' className='text-zinc-300 hover:text-white transition-colors duration-150'>Returns</a></li>
              <li><a href='#' className='text-zinc-300 hover:text-white transition-colors duration-150'>Privacy Policy</a></li>
            </ul>
          </div>

          <div>
            <h4 className='text-sm font-semibold uppercase tracking-wider text-zinc-400 mb-4'>
              Contact
            </h4>
            <ul className='space-y-3 text-sm'>
              <li className='text-zinc-300'>123 Main St</li>
              <li className='text-zinc-300'>New York, NY 10001</li>
              <li className='text-zinc-300'>(555) 555-5555</li>
              <li className='text-zinc-300'>info@acmestore.com</li>
            </ul>
          </div>

          <div className='col-span-2 md:col-span-4 lg:col-span-1'>
            <h4 className='text-sm font-semibold uppercase tracking-wider text-zinc-400 mb-4'>
              Newsletter
            </h4>
            <form onSubmit={(e) => e.preventDefault()} className='space-y-3'>
              <input
                type='email'
                placeholder='Your email'
                className='w-full px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm'
              />
              <button
                type='submit'
                className='w-full bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors duration-200 text-sm font-medium'
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>

        <div className='border-t border-zinc-800 mt-12 pt-8'>
          <div className='flex flex-col md:flex-row items-center justify-between gap-6'>
            <p className='text-sm text-zinc-400'>© 2026 Acme Store. All rights reserved.</p>
            <div className='flex items-center gap-4'>
              <a href='#' className='text-zinc-400 hover:text-white transition-colors duration-150'>
                <i className='fa-brands fa-facebook text-xl'></i>
              </a>
              <a href='#' className='text-zinc-400 hover:text-white transition-colors duration-150'>
                <i className='fa-brands fa-twitter text-xl'></i>
              </a>
              <a href='#' className='text-zinc-400 hover:text-white transition-colors duration-150'>
                <i className='fa-brands fa-instagram text-xl'></i>
              </a>
              <a href='#' className='text-zinc-400 hover:text-white transition-colors duration-150'>
                <i className='fa-brands fa-linkedin text-xl'></i>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;