// Test API endpoints
const API_URL = 'http://localhost:5000/api';

fetch(`${API_URL}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'admin@travel.com',
    password: 'password',
  }),
})
  .then((r) => r.json())
  .then((d) => {
    if (d.token) {
      console.log('Login successful:', d.user);
    } else {
      console.error('Login failed:', d);
    }
  })
  .catch((err) => console.error('Error:', err.message));
