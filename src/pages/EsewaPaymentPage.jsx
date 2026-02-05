// src/pages/EsewaPaymentPage.jsx
import React from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import '../css/EsewaPaymentPage.css';

const EsewaPaymentPage = () => {
  const { cartItems, getCartTotal, clearCart } = useCart();
  const { user } = useAuth(); // Get user for their token
  const navigate = useNavigate();
  const location = useLocation(); // Get shipping info passed from checkout

  // Get shippingInfo from the previous page's state
  const { shippingInfo } = location.state || {};

  const totalAmount = getCartTotal();
  const esewaQrCodeImageUrl = '/assets/esewa.png';

  // --- THIS IS THE NEW FUNCTION TO CREATE THE ORDER ---
  const handlePlaceOrder = async () => {
    try {
      // 1. Prepare the order data
      const orderData = {
        orderItems: cartItems.map(item => ({
          name: item.name,
          qty: item.quantity,
          image: item.image,
          price: item.price,
          id: item.id // The backend expects 'id' to create the product reference
        })),
        shippingInfo: shippingInfo,
        totalPrice: totalAmount,
        // Other fields like paymentInfo will be set by the backend
      };

      // 2. Send the order data to the backend API
      const response = await fetch('http://localhost:5005/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': user.token, // Authorize the user
        },
        body: JSON.stringify(orderData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to place order');
      }

      // 3. If successful, clear the cart and go to the success page
      alert('Order placed successfully!');
      clearCart();
      navigate('/order-success');

    } catch (error) {
      console.error('Error placing order:', error);
      alert(`Error: ${error.message}`);
    }
  };

  if (!shippingInfo || cartItems.length === 0) {
    return (
      <div className="esewa-payment-page empty-payment">
        <h2>Something went wrong</h2>
        <p>Please start the checkout process again from your cart.</p>
        <Link to="/cart" className="btn btn-primary">Go to Cart</Link>
      </div>
    );
  }

  return (
    <div className="esewa-payment-page">
      <header className="payment-header">
        <h1>eSewa Payment</h1>
        <p className="payment-subheader">Complete your purchase by scanning the QR code.</p>
      </header>
      <div className="payment-details-container">
        <div className="qr-code-section">
          <h2>Scan to Pay with eSewa</h2>
          <div className="qr-image-wrapper">
            <img src={esewaQrCodeImageUrl} alt="eSewa QR Code" />
          </div>
          <div className="amount-to-pay">
            <h3>Total Amount:</h3>
            <p className="total-amount-value">Rs. {totalAmount.toLocaleString()}</p>
          </div>
        </div>
        <div className="payment-instructions-section">
          <h2>Payment Instructions</h2>
          <ol className="instructions-list">
            <li>Open your eSewa mobile application.</li>
            <li>Tap on the 'Scan & Pay' or QR icon.</li>
            <li>Scan the QR code and enter the exact amount.</li>
          </ol>
          <div className="after-payment-info">
            <h3>After Payment:</h3>
            <p>Click the "Place Order" button below to confirm your order in our system.</p>
          </div>
        </div>
      </div>
      <footer className="payment-actions-footer">
        {/* The button now calls handlePlaceOrder to create the order */}
        <button onClick={handlePlaceOrder} className="btn btn-success">
          I Have Paid (Place Order)
        </button>
        <Link to="/checkout" className="btn btn-secondary">Back to Checkout</Link>
      </footer>
    </div>
  );
};

export default EsewaPaymentPage;
