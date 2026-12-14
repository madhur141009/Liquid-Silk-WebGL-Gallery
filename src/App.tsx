import { useState } from 'react';
import { SiteHeader } from './components/SiteHeader';
import { Hero } from './components/Hero';
import { SilkGallery } from './components/SilkGallery';
import { Approach, Footer } from './components/Approach';
import { PageBackdrop } from './components/PageBackdrop';

export function App() {
  const [studyOpen, setStudyOpen] = useState(false);

  return (
    <div className="relative min-h-screen bg-[#08070A] text-[#F4EFE8]">
      <PageBackdrop />
      <SiteHeader hidden={studyOpen} />

      <main className="relative z-10">
        <div
          className={`transition-opacity duration-300 ${
            studyOpen ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <Hero />
        </div>

        <SilkGallery onStudyChange={setStudyOpen} />

        <div
          className={`transition-opacity duration-300 ${
            studyOpen ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <Approach />
          <Footer />
        </div>
      </main>
    </div>
  );
}

export default App;
