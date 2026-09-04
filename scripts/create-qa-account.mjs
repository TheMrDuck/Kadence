import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const p = new PrismaClient()

const QA_EMAIL = 'qa@kadence.test'
const QA_PASSWORD = 'KadenceQA2026!'
const QA_NAME = 'QA Auditor'

const existing = await p.user.findUnique({ where: { email: QA_EMAIL } })
if (existing) {
  console.log(`Account already exists: ${QA_EMAIL}`)
} else {
  const hash = await bcrypt.hash(QA_PASSWORD, 10)
  await p.user.create({ data: { email: QA_EMAIL, name: QA_NAME, password: hash } })
  console.log(`Created QA account: ${QA_EMAIL}`)
}

await p.$disconnect()
console.log('Done.')
