const express = require('express');
const { loginLimiter } = require('../middleware/rateLimiter');
const router = express.Router();
const User = require('../models/User');
const { generateToken } = require('../middleware/auth');

// Login Page
router.get('/login', (req, res) => {
  if (req.session.token) {
    return res.redirect('/dashboard');
  }
  
  try {
    res.render('login', { error: null });
  } catch (error) {
    console.error('Error rendering login:', error);
    res.send('<h1>Login</h1><form method="POST" action="/login"><input name="username" placeholder="Usuario" required><input name="password" type="password" placeholder="Contraseña" required><button type="submit">Entrar</button></form>');
  }
});

// Login POST
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { username, password } = req.body;
    
    console.log('Intento de login:', username);
    
    const user = await User.authenticate(username, password);
    
    if (!user) {
      console.log('Login fallido para:', username);
      try {
        return res.render('login', { 
          error: 'Usuario o contraseña incorrectos' 
        });
      } catch (error) {
        return res.send('<h1>Error de login</h1><p>Usuario o contraseña incorrectos</p><a href="/login">Volver</a>');
      }
    }

    console.log('Login exitoso:', username);
    
    const token = generateToken(user);
    req.session.token = token;
    req.session.user = {
      id: user.id,
      username: user.username,
      role: user.role,
      email: user.email
    };

    console.log('Redirigiendo a /dashboard');
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Error en login:', error);
    res.send('<h1>Error del servidor</h1><p>' + error.message + '</p><a href="/login">Volver</a>');
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/login');
});

module.exports = router;
