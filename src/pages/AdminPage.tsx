import { AdminTrust } from '../components/admin/AdminTrust';
import { AdminBusinessReviews } from '../components/admin/AdminBusinessReviews';
import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Inbox,
  Package,
  Wrench,
  Briefcase,
  ShieldCheck,
  Settings,
  Star,
  LogOut,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { useToast } from '../components/Toast';
import {
  fetchAdminCollection,
  fetchRecentAuditLogs,
  initializeDefaultCatalogData,
} from '../services/db';
import type {
  AuditLog,
  CertificationRecord,
  Dealer,
  InventoryRecord,
  Product,
  MarketplaceDeal,
  ProductEnquiry,
  ServiceRequest,
  TransactionRecord,
  WarrantyClaim,
  WarrantyRecord,
  WtbEnquiry,
  WtsEnquiry,
} from '../types/models';
import { AdminOverview } from '../components/admin/AdminOverview';
import { AdminEnquiries } from '../components/admin/AdminEnquiries';
import { AdminDeals } from '../components/admin/AdminDeals';
import { AdminInventory } from '../components/admin/AdminInventory';
import { AdminServices } from '../components/admin/AdminServices';
import { AdminOperations } from '../components/admin/AdminOperations';
import { AdminTspc } from '../components/admin/AdminTspc';
import { AdminSettings } from '../components/admin/AdminSettings';
import { getReadableErrorMessage } from '../firebase/errors';

const ADMIN_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'enquiries', label: 'Enquiries (WTB/WTS)', icon: Inbox },
  { id: 'inventory', label: 'Listings & Inventory', icon: Package },
  { id: 'deals', label: 'Marketplace Deals', icon: Briefcase },
  { id: 'trust', label: 'Verification, Reviews & Reports', icon: ShieldCheck },
  { id: 'google-reviews', label: 'Google Customer Reviews', icon: Star },
  { id: 'services', label: 'Services & Catalogue', icon: Wrench },
  { id: 'operations', label: 'Dealers, Finance & Warranty', icon: Briefcase },
  { id: 'tspc', label: 'TSPC Certificates', icon: ShieldCheck },
  { id: 'settings', label: 'Community, Settings & Logs', icon: Settings },
];

export function AdminPage() {
  const { user, authReady, isAdmin, checkingAdmin, signInWithGoogle, logout } = useAuth();
  const { refreshSiteData } = useSite();
  const { showToast } = useToast();

  const [tab, setTab] = useState('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [deals, setDeals] = useState<MarketplaceDeal[]>([]);
  const [drafts, setDrafts] = useState<Product[]>([]);
  const [wtb, setWtb] = useState<WtbEnquiry[]>([]);
  const [wts, setWts] = useState<WtsEnquiry[]>([]);
  const [productEnquiries, setProductEnquiries] = useState<ProductEnquiry[]>([]);
  const [services, setServices] = useState<ServiceRequest[]>([]);
  const [inventory, setInventory] = useState<InventoryRecord[]>([]);
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [warranties, setWarranties] = useState<WarrantyRecord[]>([]);
  const [claims, setClaims] = useState<WarrantyClaim[]>([]);
  const [certs, setCerts] = useState<CertificationRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const [p, b, s, pe, sr, inv, dl, tx, wr, cl, ct, al, dr, md] = await Promise.all([
        fetchAdminCollection<Product>('products', 'updatedAt', 150),
        fetchAdminCollection<WtbEnquiry>('wtbEnquiries'),
        fetchAdminCollection<WtsEnquiry>('wtsEnquiries'),
        fetchAdminCollection<ProductEnquiry>('productEnquiries'),
        fetchAdminCollection<ServiceRequest>('serviceRequests'),
        fetchAdminCollection<InventoryRecord>('inventory'),
        fetchAdminCollection<Dealer>('dealers'),
        fetchAdminCollection<TransactionRecord>('transactions'),
        fetchAdminCollection<WarrantyRecord>('warranties'),
        fetchAdminCollection<WarrantyClaim>('warrantyClaims'),
        fetchAdminCollection<CertificationRecord>('certifications'),
        fetchRecentAuditLogs(),
        fetchAdminCollection<Product>('listingDrafts'),
        fetchAdminCollection<MarketplaceDeal>('marketplaceDeals'),
      ]);
      setProducts(p);
      setDrafts(dr);
      setDeals(md);
      setWtb(b);
      setWts(s);
      setProductEnquiries(pe);
      setServices(sr);
      setInventory(inv);
      setDealers(dl);
      setTransactions(tx);
      setWarranties(wr);
      setClaims(cl);
      setCerts(ct);
      setAuditLogs(al);
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAll();
    }
  }, [authReady, isAdmin, loadAll]);

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      await initializeDefaultCatalogData();
      await refreshSiteData();
      await loadAll();
      showToast('Default categories, service pricing, and site settings initialized in Firestore.', 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err), 'error');
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady || checkingAdmin) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <p className="text-sm text-slate-600">Checking administrator session...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-5">
          <Lock className="w-8 h-8 text-brand-700 mx-auto" />
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">Admin Portal</h1>
            <p className="text-sm text-slate-600 mt-1">
              Sign in with an authorized THEOS PC Google account. Access is enforced by Firestore security rules.
            </p>
          </div>
          <button
            onClick={async () => {
              try {
                await signInWithGoogle();
              } catch (err) {
                showToast(getReadableErrorMessage(err), 'error');
              }
            }}
            className="w-full py-3 px-4 bg-[#0D0D12] hover:bg-slate-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Access Restricted</h1>
          <p className="text-sm text-slate-600">
            Signed in as <span className="font-mono text-xs">{user.email}</span>, which is not authorized in the THEOS PC admin role allowlist.
          </p>
          <button
            onClick={() => void logout()}
            className="px-5 py-2.5 border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 bg-[#0D0D12] text-slate-200 rounded-xl p-4 space-y-1">
          <div className="px-3 py-2 mb-2 border-b border-slate-800">
            <p className="text-xs font-semibold text-brand-400">THEOS PC Operations</p>
            <p className="text-xs text-slate-400 truncate mt-0.5">{user.email}</p>
          </div>
          {ADMIN_TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active ? 'bg-brand-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
          <div className="pt-3 mt-3 border-t border-slate-800">
            <button
              onClick={() => void logout()}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Workspace */}
        <div className="flex-1 min-w-0 w-full">
          {loadingData && tab === 'overview' && (
            <p className="text-xs text-slate-500 mb-3">Syncing records from Firestore...</p>
          )}
          {tab === 'overview' && (
            <AdminOverview
              products={products}
              wtb={wtb}
              wts={wts}
              productEnquiries={productEnquiries}
              services={services}
              transactions={transactions}
              claims={claims}
              certs={certs}
              onRefresh={() => void loadAll()}
              onSeedDefaults={() => void handleSeedDefaults()}
              seeding={seeding}
              onSelectTab={setTab}
            />
          )}
          {tab === 'enquiries' && (
            <AdminEnquiries wtb={wtb} wts={wts} productEnquiries={productEnquiries} onRefresh={loadAll} />
          )}
          {tab === 'inventory' && (
            <AdminInventory products={products} drafts={drafts} inventory={inventory} onRefresh={loadAll} />
          )}
          {tab === 'trust' && <AdminTrust/>}
          {tab === 'google-reviews' && <AdminBusinessReviews/>}
          {tab === 'deals' && <AdminDeals deals={deals} onRefresh={loadAll} />}
          {tab === 'services' && <AdminServices requests={services} onRefresh={loadAll} />}
          {tab === 'operations' && (
            <AdminOperations
              dealers={dealers}
              transactions={transactions}
              warranties={warranties}
              claims={claims}
              onRefresh={loadAll}
            />
          )}
          {tab === 'tspc' && <AdminTspc certs={certs} onRefresh={loadAll} />}
          {tab === 'settings' && <AdminSettings auditLogs={auditLogs} onRefresh={loadAll} />}
        </div>
      </div>
    </div>
  );
}
