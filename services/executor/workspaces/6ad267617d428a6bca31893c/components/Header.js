import React, { useState } from 'react';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
    if (isSearchOpen) setIsSearchOpen(false);
  };

  const toggleSearch = () => {
    setIsSearchOpen(!isSearchOpen);
    if (isMenuOpen) setIsMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-zinc-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <div className="flex-shrink-0">
            <a href="#" className="flex items-center gap-2">
              <span className="text-2xl font-black bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                Acme
              </span>
            </a>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {[
              { name: 'Home', href: '#' },
              { name: 'Shop', href: '#' },
              { name: 'Categories', href: '#' },
              { name: 'About', href: '#' },
              { name: 'Contact', href: '#' },
            ].map((item) => (
              <a
                key={item.name}
                href={item.href}
                className="text-sm font-medium text-zinc-800 hover:text-indigo-600 transition-colors duration-200 relative after:absolute after:bottom-0 after:left-0 after:w-0 after:h-0.5 after:bg-indigo-600 after:transition-all after:duration-300 hover:after:w-full"
              >
                {item.name}
              </a>
            ))}
          </nav>

          {/* Icons */}
          <div className="flex items-center space-x-4 md:space-x-6">
            <button
              onClick={toggleSearch}
              className="p-2 text-zinc-700 hover:text-indigo-600 transition-colors duration-200"
              aria-label="Search"
            >
              <i className="fa-solid fa-magnifying-glass w-4 h-4" />
            </button>
            
            <div className="relative">
              <a
                href="#"
                className="p-2 text-zinc-700 hover:text-indigo-600 transition-colors duration-200 relative"
                aria-label="Cart"
              >
                <i className="fa-solid fa-cart-shopping w-4 h-4" />
                <span className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center text-xs font-bold text-white bg-indigo-600 rounded-full">
                  3
                </span>
              </a>
            </div>

            <a
              href="#"
              className="hidden md:block p-2 text-zinc-700 hover:text-indigo-600 transition-colors duration-200"
              aria-label="Account"
            >
              <i className="fa-regular fa-user w-4 h-4" />
            </a>

            {/* Mobile menu button */}
            <button
              onClick={toggleMenu}
              className="md:hidden p-2 text-zinc-700 hover:text-indigo-600 transition-colors duration-200"
              aria-label="Menu"
            >
              {isMenuOpen ? (
                <i className="fa-solid fa-xmark w-5 h-5" />
              ) : (
                <i className="fa-solid fa-bars w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Search */}
        {isSearchOpen && (
          <div className="md:hidden py-4 transition-all duration-300 ease-in-out">
            <div className="relative">
              <input
                type="text"
                placeholder="Search products..."
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
              />
              <i className="fa-solid fa-magnifying-glass absolute left-3 top-3 text-zinc-400" />
            </div>
          </div>
        )}
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-white border-t border-zinc-100 shadow-lg">
          <div className="px-6 pt-2 pb-6 space-y-2">
            {[
              { name: 'Home', icon: 'home', href: '#' },
              { name: 'Shop', icon: 'shopping-bag', href: '#' },
              { name: 'Categories', icon: 'grid', href: '#' },
              { name: 'Account', icon: 'user', href: '#' },
              { name: 'Cart', icon: 'shopping-cart', href: '#' },
              { name: 'About', icon: 'info', href: '#' },
              { name: 'Contact', icon: 'mail', href: '#' },
            ].map((item) => (
              <a
                key={item.name}
                href={item.href}
                className="block px-4 py-3 text-zinc-800 hover:bg-zinc-50 rounded-lg transition-colors duration-200 font-medium flex items-center gap-3"
              >
                {item.name}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
