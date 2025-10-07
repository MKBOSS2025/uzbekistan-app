import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
const prisma=new PrismaClient()
async function main(){
  const teacher=await prisma.user.upsert({ where:{email:'teacher@example.com'}, update:{}, create:{ email:'teacher@example.com', password:await bcrypt.hash('pass123',10), role:'teacher' } })
  const parent=await prisma.user.upsert({ where:{email:'parent@example.com'}, update:{}, create:{ email:'parent@example.com', password:await bcrypt.hash('pass123',10), role:'parent' } })
  const student=await prisma.user.upsert({ where:{email:'student@example.com'}, update:{}, create:{ email:'student@example.com', password:await bcrypt.hash('pass123',10), role:'student' } })
  const cls=await prisma.class.create({ data:{ name:'Math-8A' } })
  await prisma.enrollment.create({ data:{ classId:cls.id, userId:student.id, role:'student' } })
  console.log('Seeded')
}
main().finally(()=>prisma.$disconnect())
