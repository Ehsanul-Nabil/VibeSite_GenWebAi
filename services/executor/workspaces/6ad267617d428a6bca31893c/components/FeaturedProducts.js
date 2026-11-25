import React from 'react';

export default function FeaturedProducts({ addToCart }) {
  const featured = [
    {
      id: 101,
      name: 'Premium Leather Jacket',
      price: 299.99,
      image: 'https://images.unsplash.com/photo-1552374196-c4e7ffc6e126?auto=format&fit=crop&w=800&q=80',
      featured: true
    },
    {
      id: 102,
      name: 'Classic Wool Coat',
      price: 249.99,
      image: 'https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&w=800&q=80',
      featured: false
    },
    {
      id: 103,
      name: 'Modern Backpack',
      price: 159.99,
      image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
      featured: true
    }
  ];

  return (
    <section className='py-20 bg-zinc-50'>
      <div className='max-w-7xl mx-auto px-6 md:px-12'>
        <div className='max-w-3xl mx-auto text-center'>
          <h2 className='text-4xl font-bold tracking-tight text-zinc-900'>
            Featured Products
          </h2>
          <p className='mt-4 text-lg text-zinc-600 leading-relaxed'>
            Discover our premium selection of carefully curated items
          </p>
        </div>

        <div className='mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8'>
          {featured.map((product) => (
            <div
              key={product.id}
              className='bg-white border border-zinc-100 rounded-2xl shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col justify-between'
            >
              <div className='aspect-square bg-zinc-50 overflow-hidden'>
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>

              <div className='p-6 flex-1 flex flex-col justify-between'>
                <div>
                  <div className='flex items-center justify-between'>
                    <h3 className='text-xl font-semibold text-zinc-900'>{product.name}</h3>
                    {product.featured && (
                      <span className='inline-flex items-center px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold ring-1 ring-indigo-100'>
                        Featured
                      </span>
                    )}
                  </div>
                  <p className='mt-3 text-lg font-bold text-indigo-600'>${product.price.toFixed(2)}</p>
                </div>

                <button
                  onClick={() => addToCart(product)}
                  className='mt-6 w-full flex items-center justify-center gap-2 px-6 py-3 bg-zinc-950 text-white font-medium rounded-lg hover:bg-zinc-800 active:scale-95 transition-all duration-200'
                >
                  <i className="fa-solid fa-cart-plus" />
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}