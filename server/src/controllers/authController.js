import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

const tokenFor = id => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const publicUser = user => ({ id: user.id, name: user.name, dateOfBirth: user.dateOfBirth, phone: user.phone, email: user.email, role: user.role, isSuperAdmin: !!user.isSuperAdmin });

export async function register(req, res) {
  let { name, dateOfBirth, phone, email, password, role } = req.body;
  if ([name, phone, email, password, role].some(v => v !== undefined && typeof v !== 'string')) return res.status(400).json({ message: 'Dữ liệu gửi lên không hợp lệ.' });
  name = name?.trim(); email = email?.trim(); phone = phone?.trim();
  if (name && name.length > 80) return res.status(400).json({ message: 'Họ tên tối đa 80 ký tự.' });
  if (!name || !dateOfBirth || !phone || !email || !password || !role) return res.status(400).json({ message: 'Vui lòng nhập đầy đủ họ tên, ngày sinh, số điện thoại, Gmail, mật khẩu và chức vụ.' });
  if (!['teacher', 'student'].includes(role)) return res.status(400).json({ message: 'Chức vụ đăng ký chỉ được chọn Giảng viên hoặc Sinh viên.' });
  if (password.length < 8) return res.status(400).json({ message: 'Mật khẩu cần ít nhất 8 ký tự.' });
  if (!/^\S+@gmail\.com$/i.test(email)) return res.status(400).json({ message: 'Vui lòng sử dụng địa chỉ Gmail hợp lệ.' });
  if (!/^\+?[0-9]{9,12}$/.test(String(phone).replace(/[ .-]/g, ''))) return res.status(400).json({ message: 'Số điện thoại không hợp lệ.' });
  if (Number.isNaN(Date.parse(dateOfBirth)) || new Date(dateOfBirth) >= new Date()) return res.status(400).json({ message: 'Ngày sinh không hợp lệ.' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Gmail đã được sử dụng.' });
  const user = await User.create({ name, dateOfBirth, phone, email: email.toLowerCase(), password: await bcrypt.hash(password, 12), role });
  res.status(201).json({ token: tokenFor(user.id), user: publicUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || '').toLowerCase() }).select('+password');
  if (!user || !await bcrypt.compare(String(password || ''), user.password)) return res.status(401).json({ message: 'Gmail hoặc mật khẩu không chính xác.' });
  if (!user.isActive) return res.status(403).json({ message: 'Tài khoản đã bị khóa.' });
  res.json({ token: tokenFor(user.id), user: publicUser(user) });
}

export async function me(req, res) { res.json({ user: publicUser(req.user) }); }
