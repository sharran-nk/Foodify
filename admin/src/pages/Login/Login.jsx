import React, { useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'

const Login = ({ url, onLogin }) => {
  const [data, setData] = useState({ email: '', password: '' })

  const submit = async (e) => {
    e.preventDefault()
    try {
      const res = await axios.post(`${url}/api/user/admin-login`, data)
      if (res.data.success) {
        onLogin(res.data.token)
      } else {
        toast.error(res.data.message)
      }
    } catch {
      toast.error('Login failed')
    }
  }

  return (
    <form onSubmit={submit} style={{ maxWidth: 320, margin: '15vh auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2>Admin Login</h2>
      <input type="email" placeholder="Email" required value={data.email} onChange={(e) => setData({ ...data, email: e.target.value })} />
      <input type="password" placeholder="Password" required value={data.password} onChange={(e) => setData({ ...data, password: e.target.value })} />
      <button type="submit">Login</button>
    </form>
  )
}

export default Login
