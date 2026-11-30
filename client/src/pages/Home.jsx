// import React, { useState } from 'react'
// import { useNavigate } from 'react-router-dom'
// import { Bot, ArrowRight, Sparkles, Store } from 'lucide-react'

// import Navbar from '../components/home/Navbar'
// import HeroSection from '../components/home/HeroSection'
// import HighlightsSection from '../components/home/HighlightsSection'
// import Footer from '../components/home/Footer'
// import LoginModal from '../components/LoginModal'
// import { useAppContext } from '../context/AppContext'

// function Home() {
//   const { user, logout } = useAppContext()
//   const navigate = useNavigate()

//   const highlights = [
//     "AI Generated Code",
//     "Fully Responsive Layouts",
//     "Production Ready Output",
//   ]

//   const [openLogin, setOpenLogin] = useState(false)
//   const [openProfile, setOpenProfile] = useState(false)

//   const handleLogOut = async () => {
//     try {
//       await logout()
//       setOpenProfile(false)
//     } catch (error) {
//       console.error("Logout error:", error)
//     }
//   }

//   const handleCreateProjectClick = () => {
//     if (!user) {
//       setOpenLogin(true)
//       return
//     }
//     navigate('/create')
//   }

//   const handleAutomateAiClick = () => {
//     if (!user) {
//       setOpenLogin(true)
//       return
//     }
//     navigate('/automate')
//   }

//   const handleMarketplaceClick = () => {
//     navigate('/marketplace')
//   }

//   return (
//     <div className='relative min-h-screen bg-[#040404] text-white overflow-hidden selection:bg-indigo-500/30 selection:text-indigo-200'>
//       {/* Ambient Background Glows */}
//       <div
//         aria-hidden='true'
//         className='pointer-events-none fixed inset-0 overflow-hidden'
//       >
//         <div className='absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full bg-indigo-600/10 blur-[130px]' />
//         <div className='absolute top-[45%] -left-32 w-[420px] h-[420px] rounded-full bg-violet-600/[0.07] blur-[120px]' />
//         <div className='absolute top-[60%] -right-32 w-[420px] h-[420px] rounded-full bg-indigo-500/[0.07] blur-[120px]' />
//       </div>

//       <Navbar
//         userData={user}
//         openProfile={openProfile}
//         setOpenProfile={setOpenProfile}
//         setOpenLogin={setOpenLogin}
//         handleLogOut={handleLogOut}
//         navigate={navigate}
//       />

//       <HeroSection
//         userData={user}
//         navigate={navigate}
//         setOpenLogin={setOpenLogin}
//       />

//       {/* Quick Launch Cards: Create Project, Automate AI & Marketplace */}
//       <section className='relative z-10 max-w-6xl mx-auto px-6 py-14 space-y-6'>
//         {/* Create New Project Entry Card (Primary Featured Card) */}
//         <div className='group relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 p-8 md:p-9 rounded-3xl bg-gradient-to-br from-indigo-500/[0.12] via-[#0c0d14]/90 to-[#08080c]/95 border border-indigo-400/25 hover:border-indigo-400/50 shadow-[0_20px_50px_-15px_rgba(79,70,229,0.2)] hover:shadow-[0_24px_60px_-12px_rgba(99,102,241,0.3)] backdrop-blur-xl transition-all duration-300'>
//           {/* Top Specular Highlight Line */}
//           <div
//             aria-hidden='true'
//             className='pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent'
//           />
//           {/* Hover Radial Sheen */}
//           <div
//             aria-hidden='true'
//             className='pointer-events-none absolute -right-20 -top-20 w-64 h-64 rounded-full bg-indigo-500/15 blur-3xl opacity-60 group-hover:opacity-100 transition-opacity duration-500'
//           />

//           <div className='relative flex items-start gap-5'>
//             <div className='p-3.5 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 shadow-inner shadow-indigo-400/10 group-hover:scale-105 group-hover:bg-indigo-500/20 group-hover:border-indigo-400/50 transition-all duration-300 shrink-0'>
//               <Sparkles className='w-6 h-6' />
//             </div>
//             <div>
//               <div className='inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-400/20'>
//                 <span className='w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse' />
//                 <span className='text-[11px] uppercase tracking-[0.16em] text-indigo-300 font-semibold'>
//                   VibeSite 2.0 Studio
//                 </span>
//               </div>
//               <h2 className='text-2xl md:text-[26px] font-bold tracking-tight text-white mt-2.5 group-hover:text-indigo-50 transition-colors'>
//                 Create a Full-Stack Project
//               </h2>
//               <p className='text-sm md:text-[15px] leading-relaxed text-white/65 mt-1.5 max-w-xl'>
//                 Describe your app idea, customize architecture options, and let Nova build your React frontend, Node API, and MongoDB database.
//               </p>
//             </div>
//           </div>

//           <button
//             onClick={handleCreateProjectClick}
//             className='relative inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm md:text-base shadow-lg shadow-indigo-600/30 hover:bg-indigo-500 hover:shadow-indigo-500/40 active:scale-[0.98] transition-all duration-200 shrink-0 cursor-pointer'
//           >
//             <span>Create Project</span>
//             <ArrowRight className='w-4 h-4 transition-transform duration-200 group-hover:translate-x-1' />
//           </button>
//         </div>

//         {/* Automate AI Entry Section */}
//         <div className='group relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 p-8 rounded-3xl bg-white/[0.025] hover:bg-white/[0.04] border border-white/10 hover:border-indigo-400/30 backdrop-blur-xl transition-all duration-300'>
//           <div
//             aria-hidden='true'
//             className='pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300'
//           />

//           <div className='relative flex items-start gap-5'>
//             <div className='p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 text-indigo-300 group-hover:scale-105 group-hover:bg-indigo-500/15 group-hover:border-indigo-400/30 transition-all duration-300 shrink-0'>
//               <Bot className='w-6 h-6' />
//             </div>
//             <div>
//               <span className='text-[11px] uppercase tracking-[0.16em] text-indigo-400/90 font-semibold'>
//                 Automate AI
//               </span>
//               <h2 className='text-2xl font-bold tracking-tight text-white mt-1.5 group-hover:text-white transition-colors'>
//                 Build & Run Autonomous AI Agents
//               </h2>
//               <p className='text-sm md:text-[15px] leading-relaxed text-white/60 mt-1.5 max-w-xl'>
//                 Connect Gmail, Google Calendar, and Instagram to automate workflows with human-in-the-loop approvals.
//               </p>
//             </div>
//           </div>

//           <button
//             onClick={handleAutomateAiClick}
//             className='relative inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-white text-[#08080a] font-semibold text-sm md:text-base shadow-sm hover:bg-indigo-50 active:scale-[0.98] transition-all duration-200 shrink-0 cursor-pointer'
//           >
//             <span>Go to Automate AI</span>
//             <ArrowRight className='w-4 h-4 transition-transform duration-200 group-hover:translate-x-1' />
//           </button>
//         </div>

//         {/* Marketplace Entry Section */}
//         <div className='group relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 p-8 rounded-3xl bg-white/[0.025] hover:bg-white/[0.04] border border-white/10 hover:border-indigo-400/30 backdrop-blur-xl transition-all duration-300'>
//           <div
//             aria-hidden='true'
//             className='pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300'
//           />

//           <div className='relative flex items-start gap-5'>
//             <div className='p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 text-indigo-300 group-hover:scale-105 group-hover:bg-indigo-500/15 group-hover:border-indigo-400/30 transition-all duration-300 shrink-0'>
//               <Store className='w-6 h-6' />
//             </div>
//             <div>
//               <span className='text-[11px] uppercase tracking-[0.16em] text-indigo-400/90 font-semibold'>
//                 Marketplace
//               </span>
//               <h2 className='text-2xl font-bold tracking-tight text-white mt-1.5 group-hover:text-white transition-colors'>
//                 Browse, Buy & Publish VibeSite Projects
//               </h2>
//               <p className='text-sm md:text-[15px] leading-relaxed text-white/60 mt-1.5 max-w-xl'>
//                 Explore ready-to-launch projects, publish your own templates, or import licensed code straight into Studio.
//               </p>
//             </div>
//           </div>

//           <button
//             onClick={handleMarketplaceClick}
//             className='relative inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-white text-[#08080a] font-semibold text-sm md:text-base shadow-sm hover:bg-indigo-50 active:scale-[0.98] transition-all duration-200 shrink-0 cursor-pointer'
//           >
//             <span>Go to Marketplace</span>
//             <ArrowRight className='w-4 h-4 transition-transform duration-200 group-hover:translate-x-1' />
//           </button>
//         </div>
//       </section>

//       <HighlightsSection
//         highlights={highlights}
//       />

//       <Footer />

//       {openLogin && (
//         <LoginModal open={openLogin} onClose={() => setOpenLogin(false)} />
//       )}
//     </div>
//   )
// }

// export default Home


import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bot, ArrowRight, Sparkles, Store, Layers } from 'lucide-react'

import Navbar from '../components/home/Navbar'
import HeroSection from '../components/home/HeroSection'
import HighlightsSection from '../components/home/HighlightsSection'
import Footer from '../components/home/Footer'
import LoginModal from '../components/LoginModal'
import { useAppContext } from '../context/AppContext'

function Home() {
  const { user, logout } = useAppContext()
  const navigate = useNavigate()

  const highlights = [
    "AI Generated Code",
    "Fully Responsive Layouts",
    "Production Ready Output",
  ]

  const [openLogin, setOpenLogin] = useState(false)
  const [openProfile, setOpenProfile] = useState(false)

  const handleLogOut = async () => {
    try {
      await logout()
      setOpenProfile(false)
    } catch (error) {
      console.error("Logout error:", error)
    }
  }

  const handleCreateProjectClick = () => {
    if (!user) {
      setOpenLogin(true)
      return
    }
    navigate('/create')
  }

  const handleVibeFusionClick = () => {
    if (!user) {
      setOpenLogin(true)
      return
    }
    navigate('/vibefusion')
  }

  const handleAutomateAiClick = () => {
    if (!user) {
      setOpenLogin(true)
      return
    }
    navigate('/automate')
  }

  const handleMarketplaceClick = () => {
    navigate('/marketplace')
  }

  return (
    <div className='relative min-h-screen bg-[#040404] text-white overflow-hidden selection:bg-indigo-500/30 selection:text-indigo-200'>
      {/* Ambient Background Glows */}
      <div
        aria-hidden='true'
        className='pointer-events-none fixed inset-0 overflow-hidden'
      >
        <div className='absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full bg-indigo-600/10 blur-[130px]' />
        <div className='absolute top-[45%] -left-32 w-[420px] h-[420px] rounded-full bg-violet-600/[0.07] blur-[120px]' />
        <div className='absolute top-[60%] -right-32 w-[420px] h-[420px] rounded-full bg-indigo-500/[0.07] blur-[120px]' />
      </div>

      <Navbar
        userData={user}
        openProfile={openProfile}
        setOpenProfile={setOpenProfile}
        setOpenLogin={setOpenLogin}
        handleLogOut={handleLogOut}
        navigate={navigate}
      />

      <HeroSection
        userData={user}
        navigate={navigate}
        setOpenLogin={setOpenLogin}
      />

      {/* Quick Launch Cards: Create Project, VibeFusion, Automate AI & Marketplace */}
      <section className='relative z-10 max-w-6xl mx-auto px-6 py-14 space-y-6'>
        {/* Create New Project Entry Card (Primary Featured Card) */}
        <div className='group relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 p-8 md:p-9 rounded-3xl bg-gradient-to-br from-indigo-500/[0.12] via-[#0c0d14]/90 to-[#08080c]/95 border border-indigo-400/25 hover:border-indigo-400/50 shadow-[0_20px_50px_-15px_rgba(79,70,229,0.2)] hover:shadow-[0_24px_60px_-12px_rgba(99,102,241,0.3)] backdrop-blur-xl transition-all duration-300'>
          {/* Top Specular Highlight Line */}
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent'
          />
          {/* Hover Radial Sheen */}
          <div
            aria-hidden='true'
            className='pointer-events-none absolute -right-20 -top-20 w-64 h-64 rounded-full bg-indigo-500/15 blur-3xl opacity-60 group-hover:opacity-100 transition-opacity duration-500'
          />

          <div className='relative flex items-start gap-5'>
            <div className='p-3.5 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 shadow-inner shadow-indigo-400/10 group-hover:scale-105 group-hover:bg-indigo-500/20 group-hover:border-indigo-400/50 transition-all duration-300 shrink-0'>
              <Sparkles className='w-6 h-6' />
            </div>
            <div>
              <div className='inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-400/20'>
                <span className='w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse' />
                <span className='text-[11px] uppercase tracking-[0.16em] text-indigo-300 font-semibold'>
                  VibeSite 2.0 Studio
                </span>
              </div>
              <h2 className='text-2xl md:text-[26px] font-bold tracking-tight text-white mt-2.5 group-hover:text-indigo-50 transition-colors'>
                Create a Full-Stack Project
              </h2>
              <p className='text-sm md:text-[15px] leading-relaxed text-white/65 mt-1.5 max-w-xl'>
                Describe your app idea, customize architecture options, and let Nova build your React frontend, Node API, and MongoDB database.
              </p>
            </div>
          </div>

          <button
            onClick={handleCreateProjectClick}
            className='relative inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm md:text-base shadow-lg shadow-indigo-600/30 hover:bg-indigo-500 hover:shadow-indigo-500/40 active:scale-[0.98] transition-all duration-200 shrink-0 cursor-pointer'
          >
            <span>Create Project</span>
            <ArrowRight className='w-4 h-4 transition-transform duration-200 group-hover:translate-x-1' />
          </button>
        </div>

        {/* VibeFusion Entry Card */}
        <div className='group relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 p-8 md:p-9 rounded-3xl bg-gradient-to-br from-indigo-500/[0.12] via-[#0c0d14]/90 to-[#08080c]/95 border border-indigo-400/25 hover:border-indigo-400/50 shadow-[0_20px_50px_-15px_rgba(79,70,229,0.2)] hover:shadow-[0_24px_60px_-12px_rgba(99,102,241,0.3)] backdrop-blur-xl transition-all duration-300'>
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent'
          />
          <div
            aria-hidden='true'
            className='pointer-events-none absolute -right-20 -top-20 w-64 h-64 rounded-full bg-indigo-500/15 blur-3xl opacity-60 group-hover:opacity-100 transition-opacity duration-500'
          />

          <div className='relative flex items-start gap-5'>
            <div className='p-3.5 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 shadow-inner shadow-indigo-400/10 group-hover:scale-105 group-hover:bg-indigo-500/20 group-hover:border-indigo-400/50 transition-all duration-300 shrink-0'>
              <Layers className='w-6 h-6' />
            </div>
            <div>
              <div className='inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-400/20'>
                <span className='w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse' />
                <span className='text-[11px] uppercase tracking-[0.16em] text-indigo-300 font-semibold'>
                  VIBEFUSION AI WORKSPACE
                </span>
              </div>
              <h2 className='text-2xl md:text-[26px] font-bold tracking-tight text-white mt-2.5 group-hover:text-indigo-50 transition-colors'>
                Chat, Compare & Synthesize AI Models
              </h2>
              <p className='text-sm md:text-[15px] leading-relaxed text-white/65 mt-1.5 max-w-xl'>
                Run multi-model chats, compare side-by-side responses across GPT, Claude, Gemini, and DeepSeek, or generate a unified consensus answer.
              </p>
            </div>
          </div>

          <button
            onClick={handleVibeFusionClick}
            className='relative inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm md:text-base shadow-lg shadow-indigo-600/30 hover:bg-indigo-500 hover:shadow-indigo-500/40 active:scale-[0.98] transition-all duration-200 shrink-0 cursor-pointer'
          >
            <span>Open VibeFusion</span>
            <ArrowRight className='w-4 h-4 transition-transform duration-200 group-hover:translate-x-1' />
          </button>
        </div>

        {/* Automate AI Entry Section */}
        <div className='group relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 p-8 rounded-3xl bg-white/[0.025] hover:bg-white/[0.04] border border-white/10 hover:border-indigo-400/30 backdrop-blur-xl transition-all duration-300'>
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300'
          />

          <div className='relative flex items-start gap-5'>
            <div className='p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 text-indigo-300 group-hover:scale-105 group-hover:bg-indigo-500/15 group-hover:border-indigo-400/30 transition-all duration-300 shrink-0'>
              <Bot className='w-6 h-6' />
            </div>
            <div>
              <span className='text-[11px] uppercase tracking-[0.16em] text-indigo-400/90 font-semibold'>
                Automate AI
              </span>
              <h2 className='text-2xl font-bold tracking-tight text-white mt-1.5 group-hover:text-white transition-colors'>
                Build & Run Autonomous AI Agents
              </h2>
              <p className='text-sm md:text-[15px] leading-relaxed text-white/60 mt-1.5 max-w-xl'>
                Connect Gmail, Google Calendar, and Instagram to automate workflows with human-in-the-loop approvals.
              </p>
            </div>
          </div>

          <button
            onClick={handleAutomateAiClick}
            className='relative inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-white text-[#08080a] font-semibold text-sm md:text-base shadow-sm hover:bg-indigo-50 active:scale-[0.98] transition-all duration-200 shrink-0 cursor-pointer'
          >
            <span>Go to Automate AI</span>
            <ArrowRight className='w-4 h-4 transition-transform duration-200 group-hover:translate-x-1' />
          </button>
        </div>

        {/* Marketplace Entry Section */}
        <div className='group relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6 p-8 rounded-3xl bg-white/[0.025] hover:bg-white/[0.04] border border-white/10 hover:border-indigo-400/30 backdrop-blur-xl transition-all duration-300'>
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300'
          />

          <div className='relative flex items-start gap-5'>
            <div className='p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 text-indigo-300 group-hover:scale-105 group-hover:bg-indigo-500/15 group-hover:border-indigo-400/30 transition-all duration-300 shrink-0'>
              <Store className='w-6 h-6' />
            </div>
            <div>
              <span className='text-[11px] uppercase tracking-[0.16em] text-indigo-400/90 font-semibold'>
                Marketplace
              </span>
              <h2 className='text-2xl font-bold tracking-tight text-white mt-1.5 group-hover:text-white transition-colors'>
                Browse, Buy & Publish VibeSite Projects
              </h2>
              <p className='text-sm md:text-[15px] leading-relaxed text-white/60 mt-1.5 max-w-xl'>
                Explore ready-to-launch projects, publish your own templates, or import licensed code straight into Studio.
              </p>
            </div>
          </div>

          <button
            onClick={handleMarketplaceClick}
            className='relative inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-white text-[#08080a] font-semibold text-sm md:text-base shadow-sm hover:bg-indigo-50 active:scale-[0.98] transition-all duration-200 shrink-0 cursor-pointer'
          >
            <span>Go to Marketplace</span>
            <ArrowRight className='w-4 h-4 transition-transform duration-200 group-hover:translate-x-1' />
          </button>
        </div>
      </section>

      <HighlightsSection
        highlights={highlights}
      />

      <Footer />

      {openLogin && (
        <LoginModal open={openLogin} onClose={() => setOpenLogin(false)} />
      )}
    </div>
  )
}

export default Home