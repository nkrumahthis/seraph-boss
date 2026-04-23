import Link from "next/link";
import { 
  ArrowRight, 
  Wallet, 
  Package, 
  Users, 
  Mic, 
  CheckCircle2, 
  Clock, 
  Zap,
  TrendingUp,
  AlertCircle
} from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans selection:bg-amber-100 selection:text-amber-900">
      <Nav />
      <main>
        <Hero />
        <ProblemSection />
        <DefinitionSection />
        <ModulesSection />
        <LeadMagnetSection />
        <WaitlistSection id="waitlist" />
      </main>
      <Footer />
    </div>
  );
}

function Nav() {
  return (
    <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-zinc-200/50">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg tracking-tighter">B</span>
          </div>
          <div className="flex flex-col -space-y-1">
            <span className="text-lg font-bold tracking-tight text-zinc-900 font-heading">BOSS</span>
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">by Seraph</span>
          </div>
        </div>
        
        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-zinc-500">
          <Link href="#problem" className="hover:text-zinc-900 transition-colors">The Problem</Link>
          <Link href="#modules" className="hover:text-zinc-900 transition-colors">Modules</Link>
          <Link href="/tools" className="hover:text-zinc-900 transition-colors">Free Tools</Link>
        </nav>

        <div className="flex items-center gap-4">
          <Link
            href="#waitlist"
            className="text-sm font-bold bg-zinc-900 text-white px-5 py-2.5 rounded-full hover:bg-zinc-800 transition-all hover:scale-105 active:scale-95 shadow-lg shadow-zinc-200"
          >
            Join Waitlist
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative pt-32 pb-20 px-6 overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 pointer-events-none">
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-amber-200/20 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-1/4 w-96 h-96 bg-zinc-200/30 rounded-full blur-3xl" />
      </div>

      <div className="max-w-5xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 bg-white border border-zinc-200 px-4 py-2 rounded-full shadow-sm mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
          <span className="text-xs font-bold text-zinc-600 uppercase tracking-widest">Now in Early Access for Ghanaian SMEs</span>
        </div>

        <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight leading-[1.1] mb-8 text-zinc-900 font-heading">
          Stop Guessing. <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-zinc-900 via-zinc-800 to-amber-600">
            Start Running Your Business.
          </span>
        </h1>

        <p className="text-xl sm:text-2xl text-zinc-500 max-w-3xl mx-auto leading-relaxed mb-12 font-medium">
          The <span className="text-zinc-900 font-bold underline decoration-amber-400 decoration-4 underline-offset-4">Business Operating System (BOS)</span> that connects your cash, stock, and people into one clear view.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-lg mx-auto">
          <div className="relative w-full">
            <input 
              type="tel" 
              placeholder="Your WhatsApp number"
              className="w-full px-6 py-4 rounded-2xl border-2 border-zinc-200 focus:border-zinc-900 focus:outline-none transition-all text-lg font-medium"
            />
          </div>
          <button className="w-full sm:w-auto whitespace-nowrap bg-zinc-900 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-zinc-800 transition-all shadow-xl shadow-zinc-200 flex items-center justify-center gap-2 group">
            Get Early Access
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        <p className="mt-6 text-sm text-zinc-400 font-medium flex items-center justify-center gap-4">
          <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-amber-500" /> No credit card</span>
          <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-amber-500" /> 14-day free trial</span>
          <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-amber-500" /> No setup fees</span>
        </p>
      </div>
    </section>
  );
}

function ProblemSection() {
  const pains = [
    {
      title: "Scattered Balances",
      description: "You're checking three different apps and a notebook just to find your real bank balance.",
      icon: <Wallet className="w-6 h-6" />,
    },
    {
      title: "Stock Guesses",
      description: "You don't know if you're actually making a profit after MoMo fees and stock loss.",
      icon: <Package className="w-6 h-6" />,
    },
    {
      title: "Manual Payroll",
      description: "Payroll takes a whole morning of manual transfers and chaotic WhatsApp messages.",
      icon: <Users className="w-6 h-6" />,
    },
  ];

  return (
    <section id="problem" className="py-24 px-6 bg-zinc-900 text-white overflow-hidden relative">
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <h2 className="text-sm font-bold text-amber-500 uppercase tracking-[0.2em] mb-4 font-heading">The Reality</h2>
            <h3 className="text-4xl sm:text-5xl font-bold leading-tight mb-8 font-heading">
              Running a business shouldn't feel like fighting a fire every morning.
            </h3>
            <p className="text-xl text-zinc-400 mb-12 leading-relaxed">
              Most Ghanaian SMEs run on a patchwork of disconnected tools. When your money moves, your records don't. That gap is where profit disappears.
            </p>
            
            <div className="space-y-6">
              {pains.map((pain, i) => (
                <div key={i} className="flex gap-4 p-6 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                  <div className="mt-1 text-amber-500">{pain.icon}</div>
                  <div>
                    <h4 className="font-bold text-lg mb-1 font-heading">{pain.title}</h4>
                    <p className="text-zinc-500 leading-relaxed">{pain.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-tr from-amber-500/20 to-transparent rounded-3xl blur-2xl group-hover:blur-3xl transition-all" />
            <div className="relative aspect-square bg-zinc-800 rounded-3xl border border-white/10 flex flex-col p-8 shadow-2xl">
              <div className="mb-auto">
                <div className="flex items-center justify-between mb-8">
                  <div className="h-8 w-32 bg-zinc-700 rounded-md animate-pulse" />
                  <div className="h-8 w-8 bg-zinc-700 rounded-full animate-pulse" />
                </div>
                <div className="space-y-4">
                  <div className="h-12 w-full bg-zinc-700/50 rounded-xl" />
                  <div className="h-12 w-full bg-zinc-700/50 rounded-xl" />
                  <div className="h-12 w-3/4 bg-zinc-700/50 rounded-xl" />
                </div>
              </div>
              <div className="mt-12 p-6 bg-amber-500/10 border border-amber-500/20 rounded-2xl">
                <div className="flex items-center gap-3 mb-2">
                  <AlertCircle className="w-5 h-5 text-amber-500" />
                  <span className="font-bold text-amber-500 uppercase tracking-widest text-xs">Fragmented Operations</span>
                </div>
                <p className="text-sm text-zinc-400 leading-relaxed italic">
                  "I spend more time fixing records than I do finding customers."
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function DefinitionSection() {
  return (
    <section className="py-24 px-6 bg-white">
      <div className="max-w-4xl mx-auto text-center">
        <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-[0.2em] mb-4 font-heading">The Solution</h2>
        <h3 className="text-4xl sm:text-6xl font-extrabold text-zinc-900 mb-8 tracking-tight font-heading">
          What is a <span className="text-amber-600">BOSS</span>?
        </h3>
        <p className="text-2xl text-zinc-600 leading-relaxed mb-12">
          BOSS stands for <span className="font-bold text-zinc-900 italic">Business Operating System</span>. 
          It's not just another app — it's the core engine of your company.
        </p>
        
        <div className="grid sm:grid-cols-3 gap-8 text-left">
          <div className="p-6">
            <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center mb-6 text-amber-600">
              <Zap className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-xl mb-3">Modular</h4>
            <p className="text-zinc-500 leading-relaxed">Start with just the Cash Ledger. Add Inventory when you're ready. No complex setups.</p>
          </div>
          <div className="p-6">
            <div className="w-12 h-12 bg-zinc-50 rounded-xl flex items-center justify-center mb-6 text-zinc-900">
              <TrendingUp className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-xl mb-3">Connected</h4>
            <p className="text-zinc-500 leading-relaxed">When you pay staff via MoMo, your cash ledger updates automatically. Everything talks.</p>
          </div>
          <div className="p-6">
            <div className="w-12 h-12 bg-zinc-900 rounded-xl flex items-center justify-center mb-6 text-white">
              <Clock className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-xl mb-3">Real-Time</h4>
            <p className="text-zinc-500 leading-relaxed">See your profit and loss as it happens, not three weeks after the month ends.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function ModulesSection() {
  const modules = [
    {
      name: "Cash Ledger",
      tag: "Money Management",
      description: "One total across bank, MoMo, and petty cash. See exactly who holds what and where every cedi went.",
      icon: <Wallet className="w-8 h-8" />,
    },
    {
      name: "Inventory",
      tag: "Stock Control",
      description: "Know your stock levels at a glance. Track raw materials to finished goods without the spreadsheet headache.",
      icon: <Package className="w-8 h-8" />,
    },
    {
      name: "One-Click Payroll",
      tag: "People & Payments",
      description: "Pay all your staff — bank or MoMo — in two clicks. All tax and pension records generated automatically.",
      icon: <Users className="w-8 h-8" />,
    },
    {
      name: "Voice Assistant",
      tag: "Agentic Recording",
      description: "Too busy to type? Just speak. BOSS understands and records your transactions for you to confirm later.",
      icon: <Mic className="w-8 h-8" />,
    },
  ];

  return (
    <section id="modules" className="py-24 px-6 bg-zinc-50">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-[0.2em] mb-4 font-heading">Four Modules. One Engine.</h2>
          <h3 className="text-4xl font-bold text-zinc-900 font-heading">Built for how you actually work.</h3>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {modules.map((m, i) => (
            <div key={i} className="group bg-white p-8 rounded-3xl border border-zinc-200 hover:border-zinc-900 transition-all hover:shadow-2xl hover:shadow-zinc-200">
              <div className="mb-6 text-zinc-400 group-hover:text-zinc-900 transition-colors">{m.icon}</div>
              <div className="inline-block text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-100 px-2.5 py-1 rounded-full mb-4 uppercase tracking-wider font-heading">
                {m.tag}
              </div>
              <h4 className="text-xl font-bold mb-4 text-zinc-900 font-heading">{m.name}</h4>
              <p className="text-zinc-500 text-sm leading-relaxed">{m.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function LeadMagnetSection() {
  return (
    <section className="py-24 px-6 bg-white border-y border-zinc-100">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-12">
        <div className="flex-1">
          <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-[0.2em] mb-4 font-heading">Get Value First</h2>
          <h3 className="text-4xl font-bold text-zinc-900 mb-6 font-heading">Free tools for every Ghanaian business owner.</h3>
          <p className="text-lg text-zinc-600 mb-8 leading-relaxed">
            We've built professional generators for invoices, payslips, and stock sheets. No account required. Genuinely free, with perfect GHS formatting.
          </p>
          <Link 
            href="/tools" 
            className="inline-flex items-center gap-2 text-zinc-900 font-bold hover:gap-4 transition-all group underline underline-offset-8 decoration-2 decoration-amber-400"
          >
            Explore Free Tools <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
        <div className="flex-1 grid grid-cols-2 gap-4">
          <div className="aspect-[4/3] bg-zinc-50 rounded-2xl border border-zinc-100 flex items-center justify-center p-6 text-center">
            <span className="text-sm font-bold text-zinc-400">Invoice Generator</span>
          </div>
          <div className="aspect-[4/3] bg-zinc-50 rounded-2xl border border-zinc-100 flex items-center justify-center p-6 text-center">
            <span className="text-sm font-bold text-zinc-400">Payslip Generator</span>
          </div>
          <div className="aspect-[4/3] bg-zinc-50 rounded-2xl border border-zinc-100 flex items-center justify-center p-6 text-center">
            <span className="text-sm font-bold text-zinc-400">Stock Calculator</span>
          </div>
          <div className="aspect-[4/3] bg-zinc-900 rounded-2xl flex items-center justify-center p-6 text-center text-white">
            <span className="text-sm font-bold">More Coming Soon</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function WaitlistSection({ id }: { id: string }) {
  return (
    <section id={id} className="py-32 px-6 bg-zinc-50 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full -z-10 pointer-events-none opacity-40">
        <div className="absolute top-0 left-1/2 w-[800px] h-[800px] bg-amber-200/30 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-4xl mx-auto bg-white p-12 sm:p-20 rounded-[3rem] border border-zinc-200 shadow-2xl relative">
        <div className="text-center mb-12">
          <h2 className="text-4xl sm:text-5xl font-extrabold text-zinc-900 mb-6 tracking-tight font-heading">Join the Early Access List</h2>
          <p className="text-xl text-zinc-500 leading-relaxed max-w-2xl mx-auto font-medium">
            We're onboarding businesses in small batches to ensure high-quality support. Reserve your spot today and get a <span className="text-zinc-900 font-bold">Free Operations Audit</span> when we launch.
          </p>
        </div>
        
        <form className="max-w-lg mx-auto space-y-4">
          <input 
            type="tel" 
            placeholder="WhatsApp Number" 
            className="w-full px-6 py-4 rounded-2xl border border-zinc-200 focus:border-zinc-900 focus:outline-none transition-all font-medium text-lg"
          />
          <div className="grid sm:grid-cols-2 gap-4">
            <input 
              type="text" 
              placeholder="First Name" 
              className="w-full px-6 py-4 rounded-2xl border border-zinc-200 focus:border-zinc-900 focus:outline-none transition-all font-medium"
            />
            <input 
              type="text" 
              placeholder="Business Name" 
              className="w-full px-6 py-4 rounded-2xl border border-zinc-200 focus:border-zinc-900 focus:outline-none transition-all font-medium"
            />
          </div>
          <input 
            type="email" 
            placeholder="Email Address (Optional)" 
            className="w-full px-6 py-4 rounded-2xl border border-zinc-200 focus:border-zinc-900 focus:outline-none transition-all font-medium"
          />
          <button className="w-full bg-zinc-900 text-white px-8 py-5 rounded-2xl font-bold text-xl hover:bg-zinc-800 transition-all shadow-xl shadow-zinc-200 flex items-center justify-center gap-3 active:scale-[0.98] font-heading">
            Join the Waitlist
            <ArrowRight className="w-6 h-6" />
          </button>
          <p className="text-center text-zinc-400 text-sm font-medium">
            By joining, you agree to receive early access updates via email and WhatsApp.
          </p>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="py-20 px-6 bg-white border-t border-zinc-100">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between gap-12 mb-20">
          <div className="max-w-xs">
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg tracking-tighter">B</span>
              </div>
              <div className="flex flex-col -space-y-1">
                <span className="text-lg font-bold tracking-tight text-zinc-900">BOSS</span>
                <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">by Seraph</span>
              </div>
            </div>
            <p className="text-zinc-500 leading-relaxed mb-6">
              The modern Business Operating System for growth-minded SMEs in Ghana. Built for transparency, speed, and scale.
            </p>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-12">
            <div>
              <h5 className="font-bold text-zinc-900 mb-6">Product</h5>
              <ul className="space-y-4 text-zinc-500 text-sm font-medium">
                <li><Link href="#modules" className="hover:text-zinc-900 transition-colors">Cash Ledger</Link></li>
                <li><Link href="#modules" className="hover:text-zinc-900 transition-colors">Inventory</Link></li>
                <li><Link href="#modules" className="hover:text-zinc-900 transition-colors">Payroll</Link></li>
                <li><Link href="#modules" className="hover:text-zinc-900 transition-colors">Pricing</Link></li>
              </ul>
            </div>
            <div>
              <h5 className="font-bold text-zinc-900 mb-6">Resources</h5>
              <ul className="space-y-4 text-zinc-500 text-sm font-medium">
                <li><Link href="/tools" className="hover:text-zinc-900 transition-colors">Free Tools</Link></li>
                <li><Link href="/blog" className="hover:text-zinc-900 transition-colors">Business Guides</Link></li>
                <li><Link href="/support" className="hover:text-zinc-900 transition-colors">Support</Link></li>
              </ul>
            </div>
            <div>
              <h5 className="font-bold text-zinc-900 mb-6">Company</h5>
              <ul className="space-y-4 text-zinc-500 text-sm font-medium">
                <li><Link href="/about" className="hover:text-zinc-900 transition-colors">About Seraph</Link></li>
                <li><Link href="/privacy" className="hover:text-zinc-900 transition-colors">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-zinc-900 transition-colors">Terms of Service</Link></li>
              </ul>
            </div>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center justify-between pt-12 border-t border-zinc-100 gap-6">
          <p className="text-zinc-400 text-sm font-medium">
            © 2026 Seraph Technologies Ltd. All rights reserved.
          </p>
          <div className="flex items-center gap-6 grayscale opacity-50">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Proudly Made in Ghana</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
