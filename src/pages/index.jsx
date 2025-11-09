import Layout from "./Layout.jsx";

import Onboarding from "./Onboarding";

import Today from "./Today";

import Library from "./Library";

import Play from "./Play";

import Goals from "./Goals";

import Progress from "./Progress";

import Settings from "./Settings";

import Videos from "./Videos";

import AdminLibrary from "./AdminLibrary";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Onboarding: Onboarding,
    
    Today: Today,
    
    Library: Library,
    
    Play: Play,
    
    Goals: Goals,
    
    Progress: Progress,
    
    Settings: Settings,
    
    Videos: Videos,
    
    AdminLibrary: AdminLibrary,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Onboarding />} />
                
                
                <Route path="/Onboarding" element={<Onboarding />} />
                
                <Route path="/Today" element={<Today />} />
                
                <Route path="/Library" element={<Library />} />
                
                <Route path="/Play" element={<Play />} />
                
                <Route path="/Goals" element={<Goals />} />
                
                <Route path="/Progress" element={<Progress />} />
                
                <Route path="/Settings" element={<Settings />} />
                
                <Route path="/Videos" element={<Videos />} />
                
                <Route path="/AdminLibrary" element={<AdminLibrary />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}