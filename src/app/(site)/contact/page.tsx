'use client'
import PageHeading from '@/components/PageHeading'

import { useState } from 'react'
import Link from 'next/link'
import { 
  FaEnvelope, 
  FaPhone, 
  FaMapMarkerAlt, 
  FaPaperPlane, 
  FaClock,
  FaMosque,
  FaGlobe,
  FaUser,
  FaComment,
  FaCheckCircle,
  FaArrowLeft
} from 'react-icons/fa'

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  })
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Your message could not be sent. Please try again.')
      setSubmitted(true)
      setFormData({ name: '', email: '', subject: '', message: '' })
      setTimeout(() => setSubmitted(false), 5000)
    } catch (err) {
      // the typed text stays in the form, so nothing is lost
      setError(err instanceof TypeError ? 'No connection. Please try again.' : (err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-950 via-green-850 to-green-950 relative overflow-hidden">
      
      {/* ============================================
          PREMIUM BACKGROUND LAYERS
          ============================================ */}
      <div className="absolute inset-0 opacity-[0.04] pointer-events-none">
        <div className="absolute inset-0" style={{
          backgroundImage: `
            repeating-linear-gradient(0deg, transparent, transparent 80px, #D4AF37 80px, #D4AF37 81px),
            repeating-linear-gradient(90deg, transparent, transparent 80px, #D4AF37 80px, #D4AF37 81px),
            repeating-linear-gradient(45deg, transparent, transparent 160px, rgba(212, 175, 55, 0.3) 160px, rgba(212, 175, 55, 0.3) 161px),
            repeating-linear-gradient(-45deg, transparent, transparent 160px, rgba(212, 175, 55, 0.3) 160px, rgba(212, 175, 55, 0.3) 161px)
          `
        }} />
      </div>

      <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E")`,
        backgroundSize: '300px 300px'
      }} />

      <div className="absolute top-0 left-0 w-full h-full">
        <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-gold-500/5 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-20%] left-[-10%] w-[600px] h-[600px] bg-gold-500/5 rounded-full blur-[120px]"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gold-500/3 rounded-full blur-[150px]"></div>
      </div>

      <div className="absolute top-10 left-10 w-20 h-20 border-t-2 border-l-2 border-gold-500/10 rounded-tl-2xl"></div>
      <div className="absolute top-10 right-10 w-20 h-20 border-t-2 border-r-2 border-gold-500/10 rounded-tr-2xl"></div>
      <div className="absolute bottom-10 left-10 w-20 h-20 border-b-2 border-l-2 border-gold-500/10 rounded-bl-2xl"></div>
      <div className="absolute bottom-10 right-10 w-20 h-20 border-b-2 border-r-2 border-gold-500/10 rounded-br-2xl"></div>

      {/* ============================================
          CONTENT
          ============================================ */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ============================================
            TITLE BAR
            ============================================ */}
        <PageHeading
  title="Contact Us"
  urTitle="ہم سے رابطہ"
  urSubtitle="اپنا پیغام ہم تک پہنچائیں"
  subtitle={<>We hear your voice. Get in touch with us.</>}
  icon={<FaEnvelope className="text-gold-500 text-xl" />}
  backHref="/">
<div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gold-500/10 border border-gold-500/20">
                  <FaClock className="text-gold-500 text-xs" />
                  <span className="text-gray-300 text-xs font-medium">Mon - Sun: 9:00 AM - 9:00 PM</span>
                </div>
              </div>
</PageHeading>

        {/* ============================================
            MAIN CONTENT - 2 COLUMN LAYOUT
            ============================================ */}
        <div className="grid lg:grid-cols-5 gap-8">
          
          {/* ============================================
              LEFT SIDE - CONTACT INFO (2 columns)
              ============================================ */}
          <div className="lg:col-span-2 space-y-6">
            {/* Location Card */}
            <div className="bg-green-850/80 border border-gold-500/20 rounded-xl p-6 hover:border-gold-500/40 transition-all hover:-translate-y-1">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-gold-500/10 border border-gold-500/20">
                  <FaMosque className="text-gold-500 text-xl" />
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-1">Location</h3>
                  <p className="text-gray-300 text-sm">
                    MASJID-E-HUSSAIN<br />
                    Darbar Hazrat Sultan Bahu<br />
                    Jung, Pakistan
                  </p>
                </div>
              </div>
            </div>

            {/* Email Card */}
            <div className="bg-green-850/80 border border-gold-500/20 rounded-xl p-6 hover:border-gold-500/40 transition-all hover:-translate-y-1">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-gold-500/10 border border-gold-500/20">
                  <FaEnvelope className="text-gold-500 text-xl" />
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-1">Email</h3>
                  <a href="mailto:mkzedurood@gmail.com" className="text-gold-500 text-sm hover:underline">
                    mkzedurood@gmail.com
                  </a>
                </div>
              </div>
            </div>

            {/* Phone & Web Card */}
            <div className="bg-green-850/80 border border-gold-500/20 rounded-xl p-6 hover:border-gold-500/40 transition-all hover:-translate-y-1">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-gold-500/10 border border-gold-500/20">
                  <FaPhone className="text-gold-500 text-xl" />
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-1">Phone & Web</h3>
                  <p className="text-gray-300 text-sm">
                    Tel: <a href="tel:+923008162244" className="text-gold-500 hover:underline">0300-8162244</a>
                  </p>
                  <p className="text-gray-300 text-sm">
                    Web: <a href="https://markaz-e-durood.vercel.app" target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:underline">
                      markaz-e-durood.vercel.app
                    </a>
                  </p>
                </div>
              </div>
            </div>

            {/* Opening Hours */}
            <div className="bg-green-850/80 border border-gold-500/20 rounded-xl p-6 hover:border-gold-500/40 transition-all">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-gold-500/10 border border-gold-500/20">
                  <FaClock className="text-gold-500 text-xl" />
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-1">Working Hours</h3>
                  <p className="text-gray-300 text-sm">
                    Mon - Sun: 9:00 AM - 9:00 PM
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ============================================
              RIGHT SIDE - CONTACT FORM (3 columns)
              ============================================ */}
          <div className="lg:col-span-3">
            <div className="bg-green-850/80 border border-gold-500/20 rounded-xl p-6 md:p-8 hover:border-gold-500/40 transition-all">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-gold-500/10 border border-gold-500/20">
                  <FaPaperPlane className="text-gold-500 text-sm" />
                </div>
                <h2 className="text-xl font-bold text-white">Send Us a Message</h2>
              </div>

              {submitted ? (
                <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-8 text-center">
                  <FaCheckCircle className="text-5xl text-green-400 mx-auto mb-4" />
                  <h3 className="text-2xl font-bold text-white mb-2">Message Sent!</h3>
                  <p className="text-gray-400 text-sm">Thank you for reaching out. We&apos;ll get back to you soon.</p>
                  <p className="text-gold-500 text-xs mt-3">InshaAllah, your message has been received.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-gray-300 text-sm block mb-1.5 flex items-center gap-2">
                        <FaUser className="text-gold-500 text-xs" /> Your Name
                      </label>
                      <input
                        type="text"
                        value={formData.name}
                      maxLength={80}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        className="w-full px-4 py-2.5 bg-green-950 border border-gold-500/20 rounded-lg focus:border-gold-500 outline-none text-white transition"
                        placeholder="Enter your name"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-gray-300 text-sm block mb-1.5 flex items-center gap-2">
                        <FaEnvelope className="text-gold-500 text-xs" /> Email
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                      maxLength={120}
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        className="w-full px-4 py-2.5 bg-green-950 border border-gold-500/20 rounded-lg focus:border-gold-500 outline-none text-white transition"
                        placeholder="your@email.com"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-gray-300 text-sm block mb-1.5 flex items-center gap-2">
                      <FaComment className="text-gold-500 text-xs" /> Subject
                    </label>
                    <input
                      type="text"
                      value={formData.subject}
                      maxLength={150}
                      onChange={(e) => setFormData({...formData, subject: e.target.value})}
                      className="w-full px-4 py-2.5 bg-green-950 border border-gold-500/20 rounded-lg focus:border-gold-500 outline-none text-white transition"
                      placeholder="What is this about?"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-gray-300 text-sm block mb-1.5 flex items-center gap-2">
                      <FaComment className="text-gold-500 text-xs" /> Message
                    </label>
                    <textarea
                      rows={5}
                      value={formData.message}
                      maxLength={3000}
                      onChange={(e) => setFormData({...formData, message: e.target.value})}
                      className="w-full px-4 py-2.5 bg-green-950 border border-gold-500/20 rounded-lg focus:border-gold-500 outline-none text-white transition resize-none"
                      placeholder="Write your message here..."
                      required
                    />
                  </div>

                  {error && <p role="alert" className="text-red-300 text-sm text-center">{error}</p>}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gold-500 hover:bg-gold-600 text-green-950 font-bold py-3 rounded-lg transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-green-950 border-t-transparent rounded-full animate-spin"></span>
                        Sending...
                      </>
                    ) : (
                      <>
                        <FaPaperPlane /> Send Message
                      </>
                    )}
                  </button>

                  <p className="text-center text-gray-500 text-[10px]">
                    <FaClock className="inline mr-1" />
                    We respond within 24 hours, InshaAllah
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* ============================================
            BOTTOM DECORATION
            ============================================ */}
        <div className="mt-16 flex items-center justify-center gap-4">
          <div className="w-16 h-px bg-gradient-to-r from-transparent to-gold-500/30"></div>
          <div className="flex items-center gap-2">
            <div className="w-1 h-1 rounded-full bg-gold-500/40"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-gold-500 shadow-lg shadow-gold-500/50"></div>
            <div className="w-1 h-1 rounded-full bg-gold-500/40"></div>
          </div>
          <div className="w-16 h-px bg-gradient-to-l from-transparent to-gold-500/30"></div>
        </div>

        <div className="mt-4 text-center">
          <p className="text-[10px] text-gray-600 tracking-wider">
            <FaMosque className="inline mr-1.5 text-gold-500/30 text-[10px]" />
            We hear your voice. Reach out to us anytime.
          </p>
        </div>

      </div>
    </div>
  )
}