import { prisma } from '@/lib/prisma'
import { randomUUID } from 'crypto'

export type AuditAction = 
  | 'LOGIN'
  | 'LOGOUT'
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'ACCESS_DENIED'
  | 'RATE_LIMITED'
  | 'INVALID_TOKEN'
  | 'EXPORT'
  | 'TOKEN_REFRESH'

export type AuditEntity = 
  | 'USER'
  | 'GOAL'
  | 'TODO'
  | 'BLOCK'
  | 'PLAN'
  | 'EXAM'
  | 'FRIEND'
  | 'COLLABORATION'
  | 'NOTIFICATION'
  | 'SESSION'
  | 'TOKEN'

interface AuditLogEntry {
  userId: string
  action: AuditAction
  entity?: AuditEntity
  entityId?: string
  metadata?: Record<string, unknown>
  ipAddress?: string
  userAgent?: string
  requestId?: string
}

/**
 * Generate a unique request ID for tracking
 */
export function generateRequestId(): string {
    return randomUUID()
}

/**
 * Create a structured log with request ID
 */
export function createLogContext(requestId?: string) {
    return {
        requestId: requestId || generateRequestId(),
        timestamp: new Date().toISOString(),
    }
}

/**
 * Write audit log entry
 */
export async function logAudit(entry: AuditLogEntry): Promise<void> {
    try {
        await prisma.activityLog.create({
            data: {
                userId: entry.userId,
                action: `AUDIT_${entry.action}`,
                entityId: entry.entityId,
                metadata: {
                    entity: entry.entity,
                    ...entry.metadata,
                    ipAddress: entry.ipAddress,
                    userAgent: entry.userAgent,
                    requestId: entry.requestId,
                    timestamp: new Date().toISOString(),
                },
            },
        })
    } catch (error) {
        console.error('Failed to write audit log:', error)
    }
}

/**
 * Log security event with full context
 */
export async function logSecurityEvent(
  userId: string,
  event: 'ACCESS_DENIED' | 'RATE_LIMITED' | 'INVALID_TOKEN' | 'TOKEN_REFRESH',
  details: Record<string, unknown> = {},
  requestId?: string
): Promise<void> {
  await logAudit({
    userId,
    action: event,
    metadata: { ...details, securityEvent: true },
    requestId,
  })
}

/**
 * Log API request with timing
 */
export async function logApiRequest(params: {
    method: string
    path: string
    userId: string
    statusCode: number
    duration: number
    ipAddress?: string
    userAgent?: string
    requestId?: string
}): Promise<void> {
    await logAudit({
        userId: params.userId || 'anonymous',
        action: 'ACCESS_DENIED', // Using as generic access log
        metadata: {
            apiRequest: true,
            method: params.method,
            path: params.path,
            statusCode: params.statusCode,
            duration: params.duration,
            userAgent: params.userAgent,
        },
        ipAddress: params.ipAddress,
        requestId: params.requestId,
    })
}