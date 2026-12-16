import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, Heart, LogOut, LayoutDashboard, PlusCircle, UserRound } from 'lucide-react';
import Logo from '../Logo';
import Button from '../ui/Button';
import { useAuth } from '../../context/AuthContext';

export default function SiteLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);
  const params = new URLSearchParams(location.search);
  const onSearch = location.pathname === '/search';

  const link = (active) => `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${active ? 'text-brand-700' : 'text-slate-600 hover:text-slate-900'}`;
  const dash = user?.role === 'admin' ? '/admin' : user?.role === 'agent' ? '/agent' : null;

  const links = (
    <>
      <Link to="/search?purpose=sale" className={link(onSearch && params.get('purpose') === 'sale')}>Buy</Link>
      <Link to="/search?purpose=rent" className={link(onSearch && params.get('purpose') === 'rent')}>Rent</Link>
      <Link to="/search?type=plot" className={link(onSearch && params.get('type') === 'plot')}>Plots</Link>
      {user && <NavLink to="/saved" className={({ isActive }) => link(isActive)}><Heart className="size-4" /> Saved</NavLink>}
      {dash && <NavLink to={dash} className={({ isActive }) => link(isActive)}><LayoutDashboard className="size-4" /> Dashboard</NavLink>}
      {user && <NavLink to="/account" className={({ isActive }) => link(isActive)}><UserRound className="size-4" /> Account</NavLink>}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only z-50 rounded bg-brand-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3 sm:px-6">
          <Link to="/" aria-label="Nestora home"><Logo /></Link>
          <nav aria-label="Main" className="hidden flex-1 items-center gap-1 md:flex">{links}</nav>
          <div className="ml-auto hidden items-center gap-2 md:flex">
            {user ? (
              <>
                {user.role !== 'buyer' && <Button to="/agent/listings/new" size="sm"><PlusCircle className="size-4" /> Add listing</Button>}
                <button type="button" onClick={logout} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"><LogOut className="size-4" /> Sign out</button>
              </>
            ) : (
              <>
                <Button to="/login" variant="ghost" size="sm">Sign in</Button>
                <Button to="/register" size="sm">Join free</Button>
              </>
            )}
          </div>
          <button type="button" onClick={() => setOpen((v) => !v)} aria-label="Menu" aria-expanded={open} className="ml-auto grid size-10 place-items-center rounded-lg hover:bg-slate-100 md:hidden">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
        {open && (
          <nav aria-label="Mobile" className="space-y-1 border-t border-slate-100 px-4 py-3 md:hidden">
            {links}
            {user ? (
              <button type="button" onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-600"><LogOut className="size-4" /> Sign out</button>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2"><Button to="/login" variant="outline">Sign in</Button><Button to="/register">Join free</Button></div>
            )}
          </nav>
        )}
      </header>
      <main id="main" className="flex-1"><Outlet /></main>
      <footer className="mt-20 bg-slate-900 text-slate-400">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
          <div><Logo light /><p className="mt-3 max-w-xs text-sm">Search homes, plots and commercial space for sale or rent. Listings are reviewed before they go live.</p></div>
          <div>
            <p className="font-semibold text-white">Explore</p>
            <ul className="mt-3 space-y-2 text-sm">
              {['Lahore', 'Karachi', 'Islamabad'].map((c) => <li key={c}><Link to={`/search?city=${c}`} className="hover:text-white">Property in {c}</Link></li>)}
            </ul>
          </div>
          <div>
            <p className="font-semibold text-white">For agents</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/register" className="hover:text-white">Create an agent account</Link></li>
              <li><Link to="/agent" className="hover:text-white">Agent dashboard</Link></li>
            </ul>
          </div>
        </div>
        <p className="border-t border-white/10 py-5 text-center text-xs">© {new Date().getFullYear()} Nestora · MERN portfolio project · All listings are demo data</p>
      </footer>
    </div>
  );
}
