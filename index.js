import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import helmet from 'helmet'
import dotenv from 'dotenv'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'
import { z } from 'zod'
import PDFDocument from 'pdfkit'
dotenv.config()
const app = express()
const prisma = new PrismaClient()
const PORT = process.env.PORT || 4777
const JWT_SECRET = process.env.JWT_SECRET || 'devsecret_change_me'
app.disable('x-powered-by')
app.use(helmet({ contentSecurityPolicy:false }))
app.use(cors({ origin:true }))
app.use(express.json({limit:'512kb'}))
app.use(morgan('dev'))
function tokenFor(u){ return jwt.sign({id:u.id,email:u.email,role:u.role}, JWT_SECRET, {expiresIn:'7d'}) }
function auth(req,res,next){ const t=(req.headers.authorization||'').replace('Bearer ',''); if(!t) return res.status(401).json({error:'no_token'}); try{ req.user=jwt.verify(t,JWT_SECRET); next() }catch{ res.status(401).json({error:'bad_token'}) } }
const zReg=z.object({ email:z.string().email(), password:z.string().min(6), role:z.enum(['student','parent','teacher']).default('student') })
const zLogin=z.object({ email:z.string().email(), password:z.string().min(1) })
app.post('/auth/register', async (req,res)=>{ const p=zReg.parse(req.body); if(await prisma.user.findUnique({where:{email:p.email}})) return res.status(409).json({error:'exists'}); const u=await prisma.user.create({data:{ email:p.email, password:await bcrypt.hash(p.password,10), role:p.role }}); res.json({ token:tokenFor(u), role:u.role }) })
app.post('/auth/login', async (req,res)=>{ const p=zLogin.parse(req.body); const u=await prisma.user.findUnique({where:{email:p.email}}); if(!u) return res.status(404).json({error:'not_found'}); if(!await bcrypt.compare(p.password,u.password)) return res.status(401).json({error:'bad_credentials'}); res.json({ token:tokenFor(u), role:u.role }) })
app.get('/classes', auth, async (req,res)=>{ res.json(await prisma.class.findMany({ orderBy:{createdAt:'desc'} })) })
app.post('/classes', auth, async (req,res)=>{ if(req.user.role!=='teacher') return res.status(403).json({error:'forbidden'}); const name=String(req.body?.name||'').trim(); if(!name) return res.status(400).json({error:'bad_request'}); res.json(await prisma.class.create({ data:{ name } })) })
app.get('/progress/by-class/:id', auth, async (req,res)=>{ const id=req.params.id; const days=Math.min(180, Math.max(7, Number(req.query.days||30))); const since=new Date(Date.now()-days*24*60*60*1000); const roster=await prisma.enrollment.findMany({ where:{ classId:id }, include:{ user:true } }); const ids=roster.map(r=>r.userId); const rows=await prisma.progress.findMany({ where:{ userId:{ in:ids }, createdAt:{ gte: since } } }); const by=new Map(); for(const r of roster){ by.set(r.userId,{ email:r.user.email, counts:{}, total:0 }) } for(const p of rows){ const x=by.get(p.userId); if(!x) continue; x.counts[p.kind]=(x.counts[p.kind]||0)+p.val; x.total+=p.val } res.json([ ...by.values() ]) })
app.get('/report/class/:id.pdf', auth, async (req,res)=>{ const cls=await prisma.class.findUnique({where:{id:req.params.id}}); if(!cls) return res.status(404).json({error:'class_not_found'}); res.setHeader('Content-Type','application/pdf'); const doc=new PDFDocument({margin:40}); doc.pipe(res); doc.fontSize(18).text('Triad — Class Report'); doc.fontSize(12).text('Class: '+cls.name); doc.end() })
app.use((req,res)=>res.status(404).json({error:'not_found'}))
app.listen(PORT, ()=>console.log('Triad desktop server on', PORT))
