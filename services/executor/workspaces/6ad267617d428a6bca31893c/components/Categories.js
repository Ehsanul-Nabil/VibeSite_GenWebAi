import React from 'react';

export default function Categories() {
  const categories = [
    {
      id: 1,
      name: 'Electronics',
      image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80',
    },
    {
      id: 2,
      name: 'Fashion',
      image: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=800&q=80',
    },
    {
      id: 3,
      name: 'Home & Garden',
      image: 'https://images.unsplash.com/photo-1583845112206-fa2c7d1c6c9a?auto=format&fit=crop&w=800&q=80',
    },
    {
      id: 4,
      name: 'Beauty',
      image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=800&q=80',
    },
    {
      id: 5,
      name: 'Sports',
      image: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=800&q=80',
    },
    {
      id: 6,
      name: 'Toys',
      image: 'https://images.unsplash.com/photo-1581350973337-c89c2bd3283e?auto=format&fit=crop&w=800&q=80',
    }
  ];

  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="text-center mb-12 md:mb-16">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold tracking-wider uppercase ring-1 ring-indigo-100 mb-4">
            Shop By Category
          </span>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-zinc-900">
            Discover Our Collections
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {categories.map((category) => (
            <a
              key={category.id}
              href="#"
              className="group block rounded-xl overflow-hidden hover:-translate-y-1 transition-all duration-300"
            >
              <div className="relative aspect-square overflow-hidden bg-zinc-100 rounded-xl">
                <img
                  src={category.image}
                  alt={category.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors duration-300" />
              </div>
              <div className="mt-4 text-center">
                <h3 className="text-lg font-semibold text-zinc-900 group-hover:text-indigo-600 transition-colors duration-200">
                  {category.name}
                </h3>
                <span className="inline-block mt-1 text-sm text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  Shop Now <i className="fa-solid fa-arrow-right ml-1"></i>
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}