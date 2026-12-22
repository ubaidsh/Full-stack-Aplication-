# Smart Inventory & Order Management System

Live: https://full-stack-aplication-253q.vercel.app

Repo: https://github.com/ubaidsh/Full-stack-Aplication-

Features: user signup with email verification, login (JWT), forgot/reset password, product and category CRUD, image upload, cart, orders with email notifications, admin dashboard, order status and user management.

Stack: MongoDB, Express, React, Node, Nodemailer, Cloudinary, Vercel.

---

## Backend setup
    cd backend
    npm install
    cp .env.example .env   # fill values
    npm run seed           # creates admin
    npm run dev            # http://localhost:5000

## API
- /api/auth: register, verify/:token, login, forgot, reset/:token, me, password
- /api/categories, /api/products (?q=&category=)
- /api/orders: place, /mine, all (admin), /:id, /:id/status
- /api/admin: stats, users

## Frontend setup
    cd frontend
    npm install
    cp .env.example .env   # VITE_API_URL=http://localhost:5000/api
    npm run dev            # http://localhost:5173
