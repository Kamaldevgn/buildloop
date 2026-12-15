import express from 'express';
import authRoutes from './features/auth/auth.routes.js';
import projectRoutes from './features/projects/projects.routes.js';
import postRoutes from './features/posts/posts.routes.js';
import notificationRoutes from './features/notifications/notifications.routes.js';
import reportRoutes from './features/reports/reports.routes.js';
import userRoutes from './features/users/users.routes.js';
import dashboardRoutes from './features/dashboard/dashboard.routes.js';
import adminRoutes from './features/admin/admin.routes.js';
import { errorHandler } from './middleware/errorHandler.js';

export const app = express();

app.use(express.json({ limit: '24kb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);
app.use(errorHandler);
