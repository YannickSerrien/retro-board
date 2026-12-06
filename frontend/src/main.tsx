import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { BoardPage } from './board/BoardPage.tsx'
import { StartPage } from './start/StartPage.tsx'
import { ThemeSwitch } from './theme/ThemeSwitch.tsx'
import './styles/tokens.css'
import './styles/base.css'
import './styles/start.css'
import './styles/board.css'
import './styles/notes.css'
import './styles/rail.css'
import './styles/theme.css'

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root element')

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <div className="app-bar">
        <ThemeSwitch />
      </div>
      <Routes>
        <Route path="/" element={<StartPage />} />
        <Route path="/boards/:boardId" element={<BoardPage />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
