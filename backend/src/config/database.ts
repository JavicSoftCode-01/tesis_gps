/**
 * Database Configuration Module
 * 
 * @author Backend Engineering Team
 * @description Centralized PrismaClient instance for database interactions.
 */

import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
});

export default prisma;
