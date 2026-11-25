import React from 'react';

const Products = () => {
  const products = [
    {
      id: 1,
      name: 'Premium Wireless Headphones',
      price: 199.99,
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      rating: 5
    },
    {
      id: 2,
      name: 'Ultra HD Smart TV',
      price: 1299.99,
      image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80',
      rating: 4
    },
    {
      id: 3,
      name: 'Ergonomic Office Chair',
      price: 349.99,
      image: 'https://images.unsplash.com/photo-1517705008128-361805f42e86?auto=format&fit=crop&w=800&q=80',
      rating: 5
    },
    {
      id: 4,
      name: 'Professional DSLR Camera',
      price: 899.99,
      image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
      rating: 5
    },
    {
      id: 5,
      name: 'Smart Fitness Watch',
      price: 249.99,
      image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      rating: 4
    },
    {
      id: 6,
      name: 'Noise Cancelling Earbuds',
      price: 179.99,
      image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80',
      rating: 4
    }
  ];

  return (
    <section className='py-20 px-6'>
      <div className='max-w-7xl mx-auto'>
        <div className='text-center mb-12'>
          <h2 className='text-4xl font-bold tracking-tight text-zinc-900'>Our Product Collection</h2>
          <p className='mt-4 text-zinc-600 max-w-2xl mx-auto'>High-quality products curated for your lifestyle and needs.</p>
        </div>

        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8'>
          {products.map((product) => (
            <div 
              key={product.id} 
              className='bg-white border border-zinc-100 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden hover:-translate-y-1'
            >
              <div className='aspect-square overflow-hidden'>
                <img 
                  src={product.image} 
                  alt={product.name} 
                  className='w-full h-full object-cover transition-transform duration-500 hover:scale-105'
                />
              </div>
              <div className='p-6'>
                <div className='flex items-center gap-1 mb-2'>
                  {[...Array(5)].map((_, i) => (
                    <i 
                      key={i} 
                      className={`fa-star ${i < product.rating ? 'fa-solid text-yellow-400' : 'fa-regular text-zinc-300'}`}
                    />
                  ))}
                </div>
                <h3 className='text-xl font-semibold text-zinc-900 mb-2'>{product.name}</h3>
                <p className='text-2xl font-bold text-indigo-600 mb-4'>${product.price.toFixed(2)}</p>
                <button 
                  className='w-full py-3 px-6 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition-colors duration-200 hover:shadow-md flex items-center justify-center gap-2'
                >
                  <i className='fa-solid fa-cart-plus' />
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Products;
