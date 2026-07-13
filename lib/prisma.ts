import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined
}

export const prisma =
    globalForPrisma.prisma ??
    new PrismaClient({
        log: process.env.NODE_ENV === 'production' ? ['error'] : ['query', 'error', 'warn'],
    })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

export class PrismaModule {
    constructor() {
        if (!prisma) {
            throw new Error('Prisma client is not initialized')
        }
    }

    get client(): PrismaClient {
        return prisma
    }

    async connect(): Promise<void> {
        await prisma.$connect()
    }

    async disconnect(): Promise<void> {
        await prisma.$disconnect()
    }

    async $executeRawUnsafe(query: string, ...params: any[]): Promise<number> {
        return prisma.$executeRawUnsafe(query, ...params)
    }

    async $queryRawUnsafe<T>(query: string, ...params: any[]): Promise<T> {
        return prisma.$queryRawUnsafe<T>(query, ...params)
    }
}

export const prismaModule = new PrismaModule()
