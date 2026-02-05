// src/pages/Homepage.jsx
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from 'react-router-dom';
import "../css/Homepage.css";
import "../css/ProfileDropdown.css";
import { FaSearch, FaUser, FaHeart, FaShoppingCart } from "react-icons/fa";
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductContext';
import { getImageSrc, fallbackImage } from '../utils/image';

const Homepage = () => {
  const { products, loading, error } = useProducts();
  const { addToCart, getCartItemCount } = useCart();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [keyword, setKeyword] = useState('');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [recoProducts, setRecoProducts] = useState([]);
  const [recoLoading, setRecoLoading] = useState(false);
  const [recoError, setRecoError] = useState('');
  const dropdownRef = useRef(null);
  
  const categories = ["Mobiles", "Laptops", "Headphones", "Gaming", "Accessories"];
  const handleImageError = (e) => {
    e.currentTarget.src = fallbackImage;
  };

  const getRecoUserId = () => {
    if (!user || !user.id) return 1;
    let hash = 0;
    const str = String(user.id);
    for (let i = 0; i < str.length; i += 1) {
      hash = (hash * 31 + str.charCodeAt(i)) % 800;
    }
    return hash + 1;
  };

  const handleLogout = () => {
    logout();
    setIsProfileOpen(false);
    navigate('/');
  };

  const handleAddToCart = (product) => {
    addToCart({ id: product._id, name: product.name, price: product.price, image: product.image });
    alert(`${product.name} added to cart!`);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (keyword.trim()) {
      navigate(`/search?keyword=${keyword}`);
      setKeyword('');
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };
    if (isProfileOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isProfileOpen]);

  useEffect(() => {
    if (!products || products.length === 0) return;

    let isMounted = true;
    const controller = new AbortController();
    const userId = getRecoUserId();

    setRecoLoading(true);
    setRecoError('');

    fetch(`http://127.0.0.1:5000/recommend?user_id=${userId}`, { signal: controller.signal })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to load recommendations');
        }
        return data;
      })
      .then((data) => {
        if (!isMounted) return;
        const productById = new Map(products.map((p) => [String(p._id), p]));
        const mapped = Array.isArray(data.recommendations)
          ? data.recommendations
              .map((rec) => productById.get(String(rec.product_id)))
              .filter(Boolean)
          : [];
        setRecoProducts(mapped);
      })
      .catch((err) => {
        if (!isMounted || err.name === 'AbortError') return;
        setRecoError(err.message || 'Recommendation service is not available');
        setRecoProducts([]);
      })
      .finally(() => {
        if (isMounted) setRecoLoading(false);
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [products, user]);


  return (
    <div className="homepage">
      <header className="header">
        <div className="logo">Gadgetify</div>
        <form onSubmit={handleSearchSubmit} className="search-box">
          <input type="text" placeholder="Search for products" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
          <button type="submit"><FaSearch /></button>
        </form>

        <div className="icons">
          {user ? (
            <div className="profile-menu-container" ref={dropdownRef}>
              <button onClick={() => setIsProfileOpen(!isProfileOpen)} className="profile-icon-button">
                <FaUser />
              </button>

              {isProfileOpen && (
                <div className="profile-dropdown">
                  <div className="dropdown-header">
                    <p>Signed in as</p>
                    <div className="dropdown-user-info">
                      <div className="user-avatar">{user.name ? user.name.charAt(0).toUpperCase() : 'U'}</div>
                      <span className="user-name">{user.name || 'User'}</span>
                    </div>
                  </div>
                  <div className="dropdown-body">
                    {user.role === 'admin' && (
                      <Link to="/admin/dashboard" className="dropdown-item" onClick={() => setIsProfileOpen(false)}>
                        Admin Dashboard
                      </Link>
                    )}
                    {/* --- THIS IS THE FIX --- */}
                    {/* Changed the button to a Link component */}
                    <Link to="/profile" className="dropdown-item" onClick={() => setIsProfileOpen(false)}>
                      View Profile
                    </Link>
                    <button onClick={handleLogout} className="dropdown-item logout">
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" title="Login/Register"><FaUser /></Link>
          )}
          <FaHeart />
          <Link to="/cart" className="cart">
            <FaShoppingCart />
            <span className="badge">{getCartItemCount()}</span>
          </Link>
        </div>
      </header>
      
      <nav className="category-nav">
        <ul>
          {categories.map((category) => (
            <li key={category}><Link to={`/category/${category}`}>{category}</Link></li>
          ))}
        </ul>
      </nav>

      <section className="hero">
        <img src="/assets/Banner.jpg" alt="Hero Banner" />
        <div className="hero-content">
          <h1>Latest Tech Deals</h1>
          <p>Save up to 40% on top brands</p>
          <button>Shop Now</button>
        </div>
      </section>


      <section className="recommendations">
        <h2>Recommended For You</h2>
        {recoLoading && <p style={{ textAlign: 'center' }}>Loading recommendations...</p>}
        {recoError && <p style={{ textAlign: 'center', color: 'red' }}>{recoError}</p>}
        {!recoLoading && !recoError && recoProducts.length === 0 && (
          <p style={{ textAlign: 'center' }}>No recommendations yet.</p>
        )}
        {!recoLoading && !recoError && recoProducts.length > 0 && (
          <div className="product-grid">
            {recoProducts.map((product) => (
              <div key={product._id} className="product-card">
                <Link to={`/product/${product._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <img
                    src={getImageSrc(product.image)}
                    alt={product.name}
                    onError={handleImageError}
                  />
                  <h3>{product.name}</h3>
                </Link>
                <p>Rs. {product.price.toLocaleString()}</p>
                <button onClick={() => handleAddToCart(product)}>Add to Cart</button>
              </div>
            ))}
          </div>
        )}
      </section>
      <section className="featured">
        <h2>Featured Products</h2>
        {loading && <p style={{ textAlign: 'center' }}>Loading products...</p>}
        {error && <p style={{ textAlign: 'center', color: 'red' }}>Error: {error}</p>}
        {!loading && !error && (
          <div className="product-grid">
            {products.map(product => (
              <div key={product._id} className="product-card">
                <Link to={`/product/${product._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <img
                    src={getImageSrc(product.image)}
                    alt={product.name}
                    onError={handleImageError}
                  />
                  <h3>{product.name}</h3>
                </Link>
                <p>Rs. {product.price.toLocaleString()}</p>
                <button onClick={() => handleAddToCart(product)}>Add to Cart</button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Homepage;
