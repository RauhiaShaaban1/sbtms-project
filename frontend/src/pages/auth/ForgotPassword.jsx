import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MdEmail, MdArrowBack } from 'react-icons/md'

export default function ForgotPassword() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-secondary-900 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-secondary-500/20 rounded-full blur-3xl" />
      </div>
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-white backdrop-blur-sm rounded-2xl flex items-center justify-center mx-auto mb-3 border border-white/20 p-1">
            <img 
              src="/images/suza_logo.jpeg" 
              alt="SUZA Logo" 
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-xl font-bold text-white">Reset Password</h1>
          <p className="text-primary-300 text-sm">SUZA Budget Tracking System</p>
        </div>
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl">
          <h2 className="text-lg font-semibold text-white mb-2">Forgot your password?</h2>
          <p className="text-primary-300 text-sm mb-6">Please contact your system administrator to reset your password.</p>
          <div className="p-4 bg-white/5 rounded-xl border border-white/10 mb-6">
            <div className="flex items-center gap-3">
              <MdEmail className="text-primary-300 text-xl flex-shrink-0" />
              <div>
                <p className="text-xs text-primary-200 font-medium">Contact Admin</p>
                <p className="text-xs text-primary-300">admin@suza.ac.tz</p>
              </div>
            </div>
          </div>
          <Link to="/login" className="flex items-center justify-center gap-2 w-full py-3 bg-white text-primary-700 font-semibold rounded-xl hover:bg-primary-50 transition-all shadow-lg">
            <MdArrowBack /> Back to Login
          </Link>
        </div>
      </motion.div>
    </div>
  )
}
