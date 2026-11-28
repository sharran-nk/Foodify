import React, { useState } from 'react'
import axios from 'axios'
import Login from './pages/Login/Login'
import Navbar from './components/Navbar/Navbar'
import Sidebar from './components/Sidebar/Sidebar'
import { Route, Routes } from 'react-router-dom'
import Add from './pages/Add/Add'
import List from './pages/List/List'
import Orders from './pages/Orders/Orders'
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const url = import.meta.env.VITE_API_URL || 'http://localhost:4000'

const App = () => {
  const [token, setToken] = useState(localStorage.getItem('adminToken') || '')
  if (token) axios.defaults.headers.common['token'] = token

  const handleLogin = (t) => {
    localStorage.setItem('adminToken', t)
    axios.defaults.headers.common['token'] = t
    setToken(t)
  }

  if (!token) {
    return (<><ToastContainer /><Login url={url} onLogin={handleLogin} /></>)
  }

  return (
    <div className='app'>
      <ToastContainer />
      <Navbar />
      <hr />
      <div className="app-content">
        <Sidebar />
        <Routes>
          <Route path="/add" element={<Add />} />
          <Route path="/list" element={<List />} />
          <Route path="/orders" element={<Orders />} />
        </Routes>
      </div>
    </div>
  )
}

export default App