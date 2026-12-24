import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FiAlertCircle, FiBarChart2, FiCalendar, FiChevronDown, FiChevronLeft, FiChevronRight, FiDownload, FiEdit2, FiGift, FiGrid, FiInfo, FiLogOut, FiMail, FiMenu, FiPackage, FiPlus, FiSave, FiSearch, FiSend, FiSettings, FiShoppingBag, FiTable, FiTrash2, FiTruck, FiUpload, FiUsers, FiX, FiMap, FiCheckCircle, FiClock, FiUser, FiPhone, FiVolume2, FiVolumeX } from 'react-icons/fi';
import Brand from '../../../components/Brand';
import XmasTree from '../../../components/images/XmasTree.png';
import fallingSnow from '../../../components/images/fallingSnow.png';
import AdminFleetMap from '../../../components/AdminFleetMap';
import { useSocket } from '../../../contexts/SocketContext';
import { useToast } from '../../../contexts/ToastContext';
import { AdminWorkspaceSkeleton, LoaderSkeleton } from '../../../components/ui/loaders-skeleton';
import { GrBlog } from "react-icons/gr";
import MediaContent from '../../../components/feed/MediaContent';
import { playSoundNotification, unlockAudio } from '../../../utils/soundEffects';
const AdminDashboard = ({ user, token, api, onLogout, theme, onThemeChange }) => {
  const [activePage, setActivePage] = useState('Dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('admin-sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [riders, setRiders] = useState([]);
  const [staff, setStaff] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tables, setTables] = useState([]);
  const [editingItem, setEditingItem] = useState(null);
  const [editingTable, setEditingTable] = useState(null);
  const [riderEditorOpen, setRiderEditorOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingOrder, setUpdatingOrder] = useState(null);

  const headers = useMemo(() => ({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }), [token]);
  const { isConnected, joinRoom, leaveRoom, on, off } = useSocket();
  const { addToast } = useToast();

  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      return window.localStorage.getItem('admin_sound_enabled') !== 'false';
    } catch {
      return true;
    }
  });

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('admin_sound_enabled', String(next));
      } catch {}
      if (next) {
        unlockAudio();
        playSoundNotification('test');
        addToast?.('Notification sounds enabled', 'info', 2000);
      } else {
        addToast?.('Notification sounds muted', 'info', 2000);
      }
      return next;
    });
  };

  useEffect(() => {
    const handleFirstInteraction = () => {
      unlockAudio();
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };
    window.addEventListener('click', handleFirstInteraction, { once: true });
    window.addEventListener('keydown', handleFirstInteraction, { once: true });
    return () => {
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };
  }, []);

  const fetchOrders = useCallback(async () => {
    const res = await fetch(`${api}/orders`, { headers });
    if (!res.ok) throw new Error('Failed to load orders');
    const data = await res.json();
    setOrders(data.orders || []);
  }, [api, headers]);

  const fetchCustomers = useCallback(async () => {
    const res = await fetch(`${api}/customers`, { headers });
    if (!res.ok) throw new Error('Failed to load customers');
    const data = await res.json();
    setCustomers(data.customers || []);
  }, [api, headers]);

  const fetchStaff = useCallback(async () => {
    const res = await fetch(`${api}/staff`, { headers });
    if (!res.ok) throw new Error('Failed to load staff');
    const data = await res.json();
    setStaff(data.staff || []);
  }, [api, headers]);
  const fetchRiders = useCallback(async () => {
    const res = await fetch(`${api}/riders`, { headers });
    if (!res.ok) throw new Error('Failed to load riders');
    const data = await res.json();
    setRiders(data.riders || []);
  }, [api, headers]);

  const fetchBookings = useCallback(async () => {
    const res = await fetch(`${api}/bookings`, { headers });
    if (!res.ok) throw new Error('Failed to load reservations');
    const data = await res.json();
    setBookings(data.bookings || []);
  }, [api, headers]);

  const fetchTables = useCallback(async () => {
    const res = await fetch(`${api}/tables`, { headers });
    if (!res.ok) throw new Error('Failed to load tables');
    const data = await res.json();
    setTables(data.tables || []);
  }, [api, headers]);

  const [menuFilters, setMenuFilters] = useState({ search: '', category: 'All', menuType: 'All', subcategory: 'All' });
  const [allCategories, setAllCategories] = useState([]);
  const [allSubcategories, setAllSubcategories] = useState([]);

  const fetchMenu = useCallback(async (filters) => {
    const params = new URLSearchParams();
    params.set('all', 'true');
    if (filters?.search) params.set('search', filters.search);
    if (filters?.category && filters.category !== 'All') params.set('category', filters.category);
    if (filters?.subcategory && filters.subcategory !== 'All') params.set('subcategory', filters.subcategory);
    if (filters?.menuType && filters.menuType !== 'All') params.set('menu_type', filters.menuType);
    const res = await fetch(`${api}/menu?${params.toString()}`, { headers });
    if (!res.ok) throw new Error('Failed to load menu');
    const data = await res.json();
    setMenu(data.items || []);
    if (data.categories) setAllCategories(data.categories);
    if (data.subcategories) setAllSubcategories(data.subcategories.filter((s) => !['Bar Bites & Sandwiches', 'Chateau Lunchbox'].includes(s)));
  }, [api, headers]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([fetchOrders(), fetchMenu(), fetchCustomers(), fetchRiders(), fetchStaff(), fetchBookings(), fetchTables()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchOrders, fetchMenu, fetchCustomers, fetchRiders, fetchStaff, fetchBookings, fetchTables]);

  useEffect(() => { loadAll(); }, [loadAll]);

  useEffect(() => {
    if (!isConnected) return;
    joinRoom('admin');

    const handleOrderCreated = (data) => {
      fetchOrders();
      if (soundEnabled) playSoundNotification('order:created');
      const orderRef = data?.order?.id ? '#' + data.order.id.slice(0, 8) : 'new order';
      addToast?.(`🔔 New order placed! ${orderRef}`, 'info', 5000);
    };

    const handleOrderStatusChanged = (data) => {
      fetchOrders();
      const status = data?.order?.status;
      const orderRef = data?.order?.id ? '#' + data.order.id.slice(0, 8) : 'order';
      if (status === 'delivered') {
        if (soundEnabled) playSoundNotification('order:delivered');
        addToast?.(`🎉 Order ${orderRef} delivered successfully!`, 'success', 5000);
      } else if (status) {
        if (soundEnabled) playSoundNotification('order:status_changed');
        addToast?.(`Order ${orderRef} status updated: ${status.replace(/_/g, ' ')}`, 'info', 4000);
      }
    };

    const handleRiderLocation = () => fetchRiders();

    const handleBookingCreated = (data) => {
      fetchBookings();
      if (soundEnabled) playSoundNotification('booking:created');
      const guest = data?.booking?.customer_name || 'Guest';
      const ref = data?.booking?.id ? ' #' + data.booking.id.slice(0, 8) : '';
      addToast?.(`🥂 New reservation${ref} from ${guest}!`, 'info', 5000);
    };

    const handleBookingUpdated = (data) => {
      fetchBookings();
      fetchTables();
      if (soundEnabled) playSoundNotification('booking:updated');
      const status = data?.booking?.status;
      if (status) {
        addToast?.(`Reservation updated: ${status.replace(/_/g, ' ')}`, 'info', 3000);
      }
    };

    on('order:created', handleOrderCreated);
    on('order:status_changed', handleOrderStatusChanged);
    on('rider:location_updated', handleRiderLocation);
    on('booking:created', handleBookingCreated);
    on('booking:updated', handleBookingUpdated);

    return () => {
      leaveRoom('admin');
      off('order:created', handleOrderCreated);
      off('order:status_changed', handleOrderStatusChanged);
      off('rider:location_updated', handleRiderLocation);
      off('booking:created', handleBookingCreated);
      off('booking:updated', handleBookingUpdated);
    };
  }, [isConnected, soundEnabled, fetchOrders, fetchBookings, fetchTables, fetchRiders, addToast, joinRoom, leaveRoom, on, off]);

  const selectPage = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
  };

  const toggleSidebar = () => {
    setSidebarCollapsed((collapsed) => {
      const nextCollapsed = !collapsed;
      try {
        window.localStorage.setItem('admin-sidebar-collapsed', String(nextCollapsed));
      } catch {
        // Keep the sidebar usable when browser storage is unavailable.
      }
      return nextCollapsed;
    });
  };

  const updateOrderStatus = async (orderId, status, riderId) => {
    setUpdatingOrder(orderId);
    try {
      const body = { status };
      if (riderId) body.rider_id = riderId;
      const res = await fetch(`${api}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Failed to update order');
      setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status } : o));
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingOrder(null);
    }
  };

  const saveMenuItem = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const menuType = form.get('menu_type') || (form.get('category') === 'Wine' ? 'wine' : 'dine_in');
    let imageUrl = form.get('image') || '';
    const imageFile = form.get('image_file');

    const isWine = form.get('category') === 'Wine';
    const enteredBasePrice = Number(form.get('base_price')) || 0;
    const calculatedPrice = isWine ? Math.round((enteredBasePrice * 1.18 * 1.35) / 100) * 100 : Number(form.get('price'));

    const body = {
      name: form.get('name'),
      category: form.get('category'),
      subcategory: form.get('subcategory') || null,
      price: calculatedPrice,
      description: form.get('description') || '',
      sides: form.get('sides') || '',
      image_url: imageUrl,
      menu_type: menuType,
      is_available: true,
      on_offer: form.get('on_offer') === 'on',
      offer: form.get('offer') || '',
      wine_type: form.get('wine_type') || null,
      grape: form.get('grape') || null,
      region: form.get('region') || null,
    };
    try {
      if (imageFile?.size) {
        const uploadBody = new FormData();
        uploadBody.append('image', imageFile);
        const uploadRes = await fetch(`${api}/menu/upload`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: uploadBody,
        });
        const uploadData = await uploadRes.json().catch(() => ({}));
        if (!uploadRes.ok) throw new Error(uploadData.error || 'Failed to upload menu image');
        imageUrl = uploadData.imageUrl;
        body.image_url = imageUrl;
      }

      if (editingItem?.id) {
        const res = await fetch(`${api}/menu/${editingItem.id}?menu_type=${encodeURIComponent(editingItem.menuType || menuType)}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error('Failed to update menu item');
        await fetchMenu(menuFilters);
        addToast('Menu item updated successfully', 'success');
      } else {
        const res = await fetch(`${api}/menu`, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error('Failed to add menu item');
        await fetchMenu(menuFilters);
        addToast('Menu item added successfully', 'success');
      }
      setEditingItem(null);
    } catch (err) {
      addToast(err.message || 'Menu update failed', 'error');
    }
  };

  const deleteMenuItem = async (itemId, menuType) => {
    try {
      const res = await fetch(`${api}/menu/${itemId}?menu_type=${encodeURIComponent(menuType || 'wine')}`, { method: 'DELETE', headers });
      if (!res.ok) throw new Error('Failed to delete menu item');
      await fetchMenu(menuFilters);
      addToast('Menu item deleted', 'success');
    } catch (err) {
      addToast(err.message || 'Delete failed', 'error');
    }
  };

  const addRider = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const res = await fetch(`${api}/riders`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: form.get('name'), phone: form.get('phone') }),
      });
      if (!res.ok) throw new Error('Failed to add rider');
      const data = await res.json();
      setRiders((prev) => [...prev, data.rider]);
      setRiderEditorOpen(false);
    } catch (err) {
      alert(err.message);
    }
  };

  const removeRider = async (riderId) => {
    try {
      const res = await fetch(`${api}/riders/${riderId}`, { method: 'DELETE', headers });
      if (!res.ok) throw new Error('Failed to remove rider');
      setRiders((prev) => prev.filter((r) => r.id !== riderId));
    } catch (err) {
      alert(err.message);
    }
  };

  const saveTable = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = { table_number: Number(form.get('table_number')), capacity: Number(form.get('capacity')) };
    try {
      if (editingTable?.id) {
        const res = await fetch(`${api}/tables/${editingTable.id}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error('Failed to update table');
        const data = await res.json();
        setTables((prev) => prev.map((t) => t.id === editingTable.id ? data.table : t));
        addToast('Table updated successfully', 'success');
      } else {
        const res = await fetch(`${api}/tables`, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error('Failed to create table');
        const data = await res.json();
        setTables((prev) => [...prev, data.table]);
        addToast('Table added successfully', 'success');
      }
      setEditingTable(null);
    } catch (err) {
      addToast(err.message || 'Table update failed', 'error');
    }
  };

  const updateTableStatus = async (tableId, status) => {
    try {
      const res = await fetch(`${api}/tables/${tableId}/status`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed to update table status');
      setTables((prev) => prev.map((t) => t.id === tableId ? { ...t, status } : t));
      addToast('Table status updated', 'success');
    } catch (err) {
      addToast(err.message || 'Status update failed', 'error');
    }
  };

  const deleteTable = async (tableId) => {
    try {
      const res = await fetch(`${api}/tables/${tableId}`, { method: 'DELETE', headers });
      if (!res.ok) throw new Error('Failed to delete table');
      setTables((prev) => prev.filter((t) => t.id !== tableId));
      addToast('Table deleted', 'success');
    } catch (err) {
      addToast(err.message || 'Delete failed', 'error');
    }
  };

  const assignTableToBooking = async (bookingId, tableId) => {
    try {
      const res = await fetch(`${api}/bookings/${bookingId}/table`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ table_id: tableId }),
      });
      if (!res.ok) throw new Error('Failed to assign table');
      await Promise.all([fetchBookings(), fetchTables()]);
    } catch (err) {
      alert(err.message);
    }
  };

  const unassignTableFromBooking = async (bookingId) => {
    try {
      const res = await fetch(`${api}/bookings/${bookingId}/table`, {
        method: 'DELETE',
        headers,
      });
      if (!res.ok) throw new Error('Failed to unassign table');
      await Promise.all([fetchBookings(), fetchTables()]);
    } catch (err) {
      alert(err.message);
    }
  };

  const todayOrders = orders.filter((o) => {
    const today = new Date().toDateString();
    return new Date(o.created_at).toDateString() === today;
  });
  const completedToday = todayOrders.filter((o) => o.status === 'completed');
  const totalSales = todayOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  const formatCurrency = (amount) => `KES ${Number(amount).toLocaleString()}`;
  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  if (loading) {
    return (
      <main className="admin-page">
        <aside className="admin-sidebar" style={{ minHeight: '100vh' }}>
          <div className="admin-sidebar-top"><Brand /></div>
          <nav className="admin-nav" style={{ padding: '20px 0' }}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} style={{ padding: '12px 16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                <LoaderSkeleton width={20} height={20} borderRadius={4} />
                <LoaderSkeleton width={100} height={16} borderRadius={4} />
              </div>
            ))}
          </nav>
        </aside>
        <section className="admin-workspace">
          <header className="admin-header" style={{ marginBottom: '24px' }}>
            <div>
              <LoaderSkeleton width={220} height={28} borderRadius={6} />
              <LoaderSkeleton width={160} height={14} borderRadius={4} style={{ marginTop: 8 }} />
            </div>
            <LoaderSkeleton width={110} height={36} borderRadius={8} />
          </header>
          <AdminWorkspaceSkeleton />
        </section>
      </main>
    );
  }

  if (error) return <main className="admin-page"><section className="admin-workspace"><div style={{ textAlign: 'center', padding: '4rem' }}><p>{error}</p><button onClick={loadAll}>Retry</button></div></section></main>;

  return <main className={`admin-page ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
    <button className="admin-mobile-toggle" onClick={() => setSidebarOpen(true)} aria-label="Open admin navigation"><FiMenu /></button>
    {sidebarOpen && <button className="admin-scrim" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" />}
    <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
      <div className="admin-sidebar-top">
        <Brand />
        <button className="admin-collapse-toggle" onClick={toggleSidebar} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!sidebarCollapsed} title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {sidebarCollapsed ? <FiChevronRight /> : <FiChevronLeft />}
        </button>
        <button className="admin-close" onClick={() => setSidebarOpen(false)} aria-label="Close admin navigation"><FiX /></button>
      </div>
      <nav className="admin-nav">
        {[{ label: 'Dashboard', icon: FiGrid },
          { label: 'Orders', icon: FiShoppingBag, count: orders.filter((o) => o.status === 'pending').length || undefined },
          { label: 'Reservations', icon: FiCalendar, count: bookings.filter((b) => b.status === 'pending').length || undefined },
          { label: 'Tables', icon: FiTable },
          { label: 'Menu', icon: FiPackage },
          { label: 'Customers', icon: FiUsers },
          { label: 'Riders', icon: FiTruck },
          { label: 'Staff', icon: FiUser },
          { label: 'Fleet Map', icon: FiMap },
          { label: 'Reports', icon: FiBarChart2 },
          { label: 'Promotions', icon: FiGift },
          { label: 'Media', icon: GrBlog },
          { label: 'Settings', icon: FiSettings },
          { label: 'Communications', icon: FiMail },
        ].map(({ label, icon: Icon, count }) => <button className={activePage === label ? 'active' : ''} key={label} onClick={() => selectPage(label)} aria-current={activePage === label ? 'page' : undefined} title={sidebarCollapsed ? label : undefined}><Icon /><span>{label}</span>{count && <b>{count}</b>}</button>)}
      </nav>
      <div className="admin-account"><div className="admin-profile"><span>{user?.full_name?.slice(0, 2).toUpperCase() || 'AD'}</span><div><strong>{user?.full_name || 'Admin'}</strong><small>Administrator</small></div></div><button className="admin-logout" onClick={onLogout} title={sidebarCollapsed ? 'Logout' : undefined}><FiLogOut /><span>Logout</span></button></div>
    </aside>
    <section className="admin-workspace">
      <header className="admin-topbar"><div><p className="eyebrow">Château254 management</p><h1>{activePage}</h1></div><div className="admin-top-actions"><button type="button" className={`admin-sound-toggle ${soundEnabled ? 'is-enabled' : 'is-muted'}`} onClick={toggleSound} title={soundEnabled ? 'Mute notification sounds' : 'Enable notification sounds'} aria-label={soundEnabled ? 'Mute notification sounds' : 'Enable notification sounds'}>{soundEnabled ? <FiVolume2 /> : <FiVolumeX />}</button><div className="admin-top-avatar">{user?.full_name?.slice(0, 2).toUpperCase() || 'AD'}</div></div></header>
      {activePage === 'Dashboard' && <DashboardContent orders={orders} todayOrders={todayOrders} completedToday={completedToday} totalSales={totalSales} formatCurrency={formatCurrency} formatTime={formatTime} onOpenOrders={() => setActivePage('Orders')} customers={customers} />}
      {activePage === 'Orders' && <OrdersContent orders={orders} onUpdateStatus={updateOrderStatus} updatingOrder={updatingOrder} riders={riders} formatCurrency={formatCurrency} formatTime={formatTime} />}
      {activePage === 'Reservations' && <ReservationsContent bookings={bookings} tables={tables} customers={customers} onAssignTable={assignTableToBooking} onUnassignTable={unassignTableFromBooking} formatTime={formatTime} />}
      {activePage === 'Tables' && <TablesContent tables={tables} setEditingTable={setEditingTable} onSave={saveTable} onDelete={deleteTable} onUpdateStatus={updateTableStatus} />}
      {activePage === 'Menu' && <MenuContent menu={menu} setEditingItem={setEditingItem} onDelete={deleteMenuItem} fetchMenu={fetchMenu} menuFilters={menuFilters} setMenuFilters={setMenuFilters} allCategories={allCategories} allSubcategories={allSubcategories} />}
      {activePage === 'Customers' && <CustomersContent customers={customers} />}
      {activePage === 'Riders' && <RidersContent riders={riders} onAdd={() => setRiderEditorOpen(true)} onRemove={removeRider} />}
      {activePage === 'Staff' && <StaffContent staff={staff} api={api} headers={headers} onRefresh={fetchStaff} />}
      {activePage === 'Fleet Map' && <FleetMapContent token={token} api={api} />}
      {activePage === 'Promotions' && <PromotionsContent api={api} headers={headers} addToast={addToast} />}
      {activePage === 'Media' && <MediaContent api={api} headers={headers} addToast={addToast} />}
      {activePage === 'Reports' && <ReportsContent api={api} headers={headers} addToast={addToast} />}
      {activePage === 'Settings' && <ThemeSettings theme={theme} onThemeChange={onThemeChange} />}
      {activePage === 'Communications' && <CommunicationsContent api={api} headers={headers} addToast={addToast} customers={customers} />}
      {editingItem && <MenuEditor item={editingItem === true ? null : editingItem} onSave={saveMenuItem} onClose={() => setEditingItem(null)} />}
      {editingTable && <TableEditor table={editingTable === true ? null : editingTable} onSave={saveTable} onClose={() => setEditingTable(null)} />}
      {riderEditorOpen && <RiderEditor onSave={addRider} onClose={() => setRiderEditorOpen(false)} />}
    </section>
  </main>;
};

const StatCard = ({ label, value, note, icon: Icon, tone }) => <article className="admin-stat"><div><span>{label}</span><strong>{value}</strong><small className={tone === 'positive' ? 'positive' : ''}>{note}</small></div><i className={tone}><Icon /></i></article>;

const DashboardContent = ({ todayOrders, completedToday, totalSales, formatCurrency, formatTime, onOpenOrders, customers }) => <><div className="admin-welcome"><div><h2>Dashboard overview</h2><p>Here is what is happening at Château254 today.</p></div></div><div className="admin-stats"><StatCard label="Today's Orders" value={todayOrders.length} note={`${completedToday.length} completed`} icon={FiShoppingBag} tone="orange" /><StatCard label="Total Sales" value={formatCurrency(totalSales)} note={`${todayOrders.length} orders`} icon={FiBarChart2} tone="blue" /><StatCard label="Delivered Orders" value={completedToday.length} note={todayOrders.length ? `${Math.round((completedToday.length / todayOrders.length) * 100)}% of total` : '0% of total'} icon={FiPackage} tone="green" /><StatCard label="Registered Customers" value={customers?.length || 0} icon={FiUsers} tone="mint" /></div><div className="admin-section-heading"><h2>Recent orders</h2><button onClick={onOpenOrders}>View all orders <FiChevronDown /></button></div><OrderTable orders={todayOrders.slice(0, 5)} formatCurrency={formatCurrency} formatTime={formatTime} compact /></>;

const OrdersContent = ({ orders, onUpdateStatus, updatingOrder, riders, formatCurrency, formatTime }) => {
  const [filter, setFilter] = useState('all');
  const [selectedRiders, setSelectedRiders] = useState({});
  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);
  const counts = { pending: orders.filter((o) => o.status === 'pending').length, preparing: orders.filter((o) => o.status === 'preparing').length, out_for_delivery: orders.filter((o) => o.status === 'out_for_delivery').length, completed: orders.filter((o) => o.status === 'completed').length, cancelled: orders.filter((o) => o.status === 'cancelled').length };
  const filters = [
    { label: 'All orders', value: 'all', count: orders.length },
    { label: 'New', value: 'pending', count: counts.pending },
    { label: 'Preparing', value: 'preparing', count: counts.preparing },
    { label: 'On the way', value: 'out_for_delivery', count: counts.out_for_delivery },
    { label: 'Completed', value: 'completed', count: counts.completed },
    { label: 'Cancelled', value: 'cancelled', count: counts.cancelled },
  ];

  return <><div className="admin-content-heading"><div><p className="eyebrow">Live order queue</p><h2>Orders</h2></div></div>
    <section className="admin-orders-panel" aria-label="Orders list">
      <div className="admin-orders-toolbar">
        <div className="admin-order-filters" role="group" aria-label="Filter orders by status">
          {filters.map(({ label, value, count }) => <button key={value} type="button" className={filter === value ? 'active' : ''} onClick={() => setFilter(value)} aria-pressed={filter === value}>
            {label}<span>{count}</span>
          </button>)}
        </div>
        <p className="admin-orders-count">Showing <strong>{filtered.length}</strong> of <strong>{orders.length}</strong> orders</p>
      </div>
      {filtered.length ? <div className="admin-order-cards">
        {filtered.map((order) => {
            const customerName = order.customer_name || 'Unknown customer';
            const initials = customerName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
            const statusLabel = order.status?.replace(/_/g, ' ') || 'Unknown';
            const isUpdating = updatingOrder === order.id;
            return <article className="admin-order-card" key={order.id}>
              <header className="admin-order-card-header">
                <div className="admin-order-id"><span>ORDER</span><strong>#{order.id.slice(0, 8)}</strong></div>
                <span className={`admin-order-status status-${order.status || 'unknown'}`}><i />{statusLabel}</span>
              </header>
              <div className="admin-order-customer"><span className="admin-order-customer-avatar">{initials || 'CU'}</span><div><strong>{customerName}</strong><span>{order.customer_email || 'Customer'}</span>{order.customer_phone && <span>{order.customer_phone}</span>}</div></div>
              <div className="admin-order-summary">
                <div><span>Items</span><strong>{order.items_count || 0} <small>{Number(order.items_count) === 1 ? 'item' : 'items'}</small></strong></div>
                <div><span>Order total</span><strong className="admin-order-total">{formatCurrency(order.total_amount)}</strong></div>
              </div>
              {order.items_summary && <p className="admin-order-items-summary"><strong>Order items:</strong> {order.items_summary}</p>}
              <div className="admin-order-address"><FiMap /><span title={order.delivery_address || ''}>{order.delivery_address || 'Address not provided'}</span></div>
              {order.payment_method === 'whatsapp' && <p className="admin-order-items-summary"><strong>Payment:</strong> To arrange on WhatsApp · unpaid</p>}
              <footer className="admin-order-card-footer">
                <div className="admin-order-time"><span>Placed {formatTime(order.created_at)} · {order.created_at ? new Date(order.created_at).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' }) : '—'}</span>
                  {order.status === 'out_for_delivery' && order.rider_name && <strong>Rider: {order.rider_name}</strong>}
                </div>
                <div className="admin-order-actions">
                {order.status === 'pending' && <>
                  <button className="admin-order-accept" disabled={isUpdating} onClick={() => onUpdateStatus(order.id, 'preparing')}>{isUpdating ? 'Accepting…' : 'Accept'}</button>
                  <button className="admin-order-reject" disabled={isUpdating} onClick={() => onUpdateStatus(order.id, 'cancelled')}>Decline</button>
                </>}
                {order.status === 'preparing' && <>
                  <select className="admin-order-rider" aria-label={`Assign rider to order ${order.id.slice(0, 8)}`} value={selectedRiders[order.id] || ''} onChange={(e) => setSelectedRiders((prev) => ({ ...prev, [order.id]: e.target.value }))}>
                    <option value="">Choose rider</option>
                    {riders.filter((r) => r.status === 'online').map((r) => <option key={r.id} value={r.id}>{r.full_name}</option>)}
                  </select>
                  <button className="admin-order-accept" disabled={isUpdating || !selectedRiders[order.id]} onClick={() => onUpdateStatus(order.id, 'out_for_delivery', selectedRiders[order.id])}>{isUpdating ? 'Sending…' : 'Dispatch'}</button>
                </>}
                {order.status !== 'pending' && order.status !== 'preparing' && <span className="admin-order-no-action">No action needed</span>}
              </div>
              </footer>
            </article>;
          })}
      </div> : <div className="admin-orders-empty"><span><FiShoppingBag /></span><strong>No {filter === 'all' ? '' : `${filters.find((item) => item.value === filter)?.label.toLowerCase()} `}orders found</strong><p>Orders matching this view will appear here.</p></div>}
    </section>
  </>;
};

const OrderTable = ({ orders, formatCurrency, formatTime, compact }) => orders.length ? <div className={`admin-order-cards admin-recent-orders ${compact ? 'compact' : ''}`}>
  {orders.map((order) => {
    const customerName = order.customer_name || 'Unknown customer';
    const initials = customerName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
    const statusLabel = order.status?.replace(/_/g, ' ') || 'Unknown';
    return <article className="admin-order-card" key={order.id}>
      <header className="admin-order-card-header">
        <div className="admin-order-id"><span>ORDER</span><strong>#{order.id.slice(0, 8)}</strong></div>
        <span className={`admin-order-status status-${order.status || 'unknown'}`}><i />{statusLabel}</span>
      </header>
      <div className="admin-order-customer"><span className="admin-order-customer-avatar">{initials || 'CU'}</span><div><strong>{customerName}</strong><span>{order.customer_email || 'Customer'}</span>{order.customer_phone && <span>{order.customer_phone}</span>}</div></div>
      <div className="admin-order-summary">
        <div><span>Items</span><strong>{order.items_count || 0} <small>{Number(order.items_count) === 1 ? 'item' : 'items'}</small></strong></div>
        <div><span>Order total</span><strong className="admin-order-total">{formatCurrency(order.total_amount)}</strong></div>
      </div>
      {order.items_summary && <p className="admin-order-items-summary"><strong>Order items:</strong> {order.items_summary}</p>}
      <div className="admin-order-address"><FiMap /><span title={order.delivery_address || ''}>{order.delivery_address || 'Address not provided'}</span></div>
      {order.payment_method === 'whatsapp' && <p className="admin-order-items-summary"><strong>Payment:</strong> To arrange on WhatsApp · unpaid</p>}
      <footer className="admin-order-card-footer">
        <div className="admin-order-time"><span>Placed {formatTime(order.created_at)} · {order.created_at ? new Date(order.created_at).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' }) : '—'}</span>
          {order.status === 'out_for_delivery' && order.rider_name && <strong>Rider: {order.rider_name}</strong>}
        </div>
      </footer>
    </article>;
  })}
</div> : <div className="admin-orders-empty"><span><FiShoppingBag /></span><strong>No orders yet</strong><p>New orders will appear here.</p></div>;

const MenuContent = ({ menu, setEditingItem, onDelete, fetchMenu, menuFilters, setMenuFilters, allCategories = [], allSubcategories = [] }) => {
  useEffect(() => {
    fetchMenu(menuFilters);
  }, [menuFilters, fetchMenu]);

  const menuTypes = [
    { label: 'All', value: 'All' },
    { label: 'Dine-In', value: 'dine_in' },
    { label: 'Take-Out', value: 'takeout' },
    { label: 'Lunchbox', value: 'lunchbox' },
    { label: 'Wines', value: 'wine' },
  ];

  const categories = useMemo(() => ['All', ...allCategories], [allCategories]);
  const subcategories = useMemo(() => ['All', ...allSubcategories.filter((s) => !['Bar Bites & Sandwiches', 'Chateau Lunchbox'].includes(s))], [allSubcategories]);

  const setMenuTypeFilter = (menuType) => {
    setMenuFilters((prev) => ({ ...prev, menuType, category: 'All', subcategory: 'All' }));
  };
  const setCategoryFilter = (category) => {
    setMenuFilters((prev) => ({ ...prev, category }));
  };
  const setSubcategoryFilter = (subcategory) => {
    setMenuFilters((prev) => ({ ...prev, subcategory }));
  };
  const setMenuSearch = (search) => {
    setMenuFilters((prev) => ({ ...prev, search }));
  };

  return <><div className="admin-content-heading"><div><p className="eyebrow">Catalog management</p><h2>Menu items</h2></div><button className="admin-primary" onClick={() => { setEditingItem(true); }}><FiPlus /> Add menu item</button></div>
    <div className="admin-menu-toolbar">
      <div className="admin-category-tabs">
        {menuTypes.map((mt) => (
          <button key={mt.value} className={`admin-category-tab ${menuFilters.menuType === mt.value ? 'active' : ''}`} onClick={() => setMenuTypeFilter(mt.value)}>
            {mt.label}
          </button>
        ))}
      </div>
      <div className="admin-category-tabs">
        {categories.map((cat) => <button key={cat} className={`admin-category-tab ${menuFilters.category === cat ? 'active' : ''}`} onClick={() => setCategoryFilter(cat)}>{cat === 'All' ? 'All categories' : cat}</button>)}
      </div>
      <div className="admin-category-tabs">
        {subcategories.map((sub) => <button key={sub} className={`admin-category-tab ${menuFilters.subcategory === sub ? 'active' : ''}`} onClick={() => setSubcategoryFilter(sub)}>{sub === 'All' ? 'All subcategories' : sub}</button>)}
      </div>
      <div className="admin-search-wrap">
        <FiSearch className="admin-search-icon" />
        <input className="admin-search-input" type="text" placeholder="Search menu by name, category or description..." value={menuFilters.search} onChange={(e) => setMenuSearch(e.target.value)} />
        {menuFilters.search && <button className="admin-search-clear" onClick={() => setMenuSearch('')} aria-label="Clear search"><FiX /></button>}
      </div>
    </div>
    <div className="admin-menu-categories">
      {menuFilters.subcategory !== 'All' ? (
        <section key={`${menuFilters.menuType}-${menuFilters.category}-${menuFilters.subcategory}`} className="admin-menu-category">
          <h3 className="admin-menu-category-title">{menuFilters.subcategory} <span className="admin-menu-category-count">{menu.length}</span></h3>
          <div className="admin-menu-grid">
            {menu.sort((a, b) => (a.order_index || 0) - (b.order_index || 0) || a.id.localeCompare(b.id)).map((item) => <article className="admin-menu-card" key={item.id}>
              {item.image && <div className="admin-menu-card-image"><img src={item.image} alt={item.name} loading="lazy" onError={(e) => { e.target.style.display = 'none'; }} /></div>}
              <div className="admin-menu-card-body">
                <div className="admin-menu-card-top">
                  <div className="admin-menu-card-icon"><FiPackage /></div>
                  <div className="admin-menu-card-info">
                    <strong className="admin-menu-card-name">{item.name}</strong>
                    <span className="admin-menu-card-category">{item.category}{item.subcategory && item.subcategory !== item.category ? ` · ${item.subcategory}` : ''}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    {item.on_offer && <span className="admin-menu-card-offer">{item.offer || 'On offer'}</span>}
                    <span className={`admin-menu-card-availability ${item.availability !== false ? 'available' : 'unavailable'}`}>{item.availability !== false ? 'Available' : 'Unavailable'}</span>
                  </div>
                </div>
                {item.description && <p className="admin-menu-card-description">{item.description}</p>}
                {(item.wineType || item.region || item.grape) && <div className="admin-menu-card-wine-meta">{(item.wineType || item.region) && <span>{[item.wineType, item.region].filter(Boolean).join(' · ')}</span>}{item.grape && <span>Grape: {item.grape}</span>}</div>}
                <div className="admin-menu-card-footer">
                  <strong className="admin-menu-card-price">KES {Number(item.price).toLocaleString()}</strong>
                  <div className="admin-menu-card-actions">
                    <button onClick={() => setEditingItem(item)} aria-label={`Edit ${item.name}`} title="Edit"><FiEdit2 /></button>
                    <button onClick={() => { if (window.confirm(`Delete "${item.name}"?`)) onDelete(item.id, item.menuType); }} aria-label={`Delete ${item.name}`} title="Delete"><FiTrash2 /></button>
                  </div>
                </div>
              </div>
            </article>)}
          </div>
        </section>
      ) : (
        Object.entries(menu.reduce((acc, item) => {
          const sub = item.subcategory || 'Other';
          acc[sub] = acc[sub] || [];
          acc[sub].push(item);
          return acc;
        }, {})).sort(([a], [b]) => a.localeCompare(b)).map(([subcategory, items]) => (
          <section key={`${menuFilters.menuType}-${menuFilters.category}-${subcategory}`} className="admin-menu-category">
            <h3 className="admin-menu-category-title">{subcategory} <span className="admin-menu-category-count">{items.length}</span></h3>
            <div className="admin-menu-grid">
              {items.sort((a, b) => (a.order_index || 0) - (b.order_index || 0) || a.id.localeCompare(b.id)).map((item) => <article className="admin-menu-card" key={item.id}>
                {item.image && <div className="admin-menu-card-image"><img src={item.image} alt={item.name} loading="lazy" onError={(e) => { e.target.style.display = 'none'; }} /></div>}
                <div className="admin-menu-card-body">
                  <div className="admin-menu-card-top">
                    <div className="admin-menu-card-icon"><FiPackage /></div>
                    <div className="admin-menu-card-info">
                      <strong className="admin-menu-card-name">{item.name}</strong>
                      <span className="admin-menu-card-category">{item.category}{item.subcategory && item.subcategory !== item.category ? ` · ${item.subcategory}` : ''}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      {item.on_offer && <span className="admin-menu-card-offer">{item.offer || 'On offer'}</span>}
                      <span className={`admin-menu-card-availability ${item.availability !== false ? 'available' : 'unavailable'}`}>{item.availability !== false ? 'Available' : 'Unavailable'}</span>
                    </div>
                  </div>
                  {item.description && <p className="admin-menu-card-description">{item.description}</p>}
                  {(item.wineType || item.region || item.grape) && <div className="admin-menu-card-wine-meta">{(item.wineType || item.region) && <span>{[item.wineType, item.region].filter(Boolean).join(' · ')}</span>}{item.grape && <span>Grape: {item.grape}</span>}</div>}
                  <div className="admin-menu-card-footer">
                    <strong className="admin-menu-card-price">KES {Number(item.price).toLocaleString()}</strong>
                    <div className="admin-menu-card-actions">
                      <button onClick={() => setEditingItem(item)} aria-label={`Edit ${item.name}`} title="Edit"><FiEdit2 /></button>
                      <button onClick={() => { if (window.confirm(`Delete "${item.name}"?`)) onDelete(item.id, item.menuType); }} aria-label={`Delete ${item.name}`} title="Delete"><FiTrash2 /></button>
                    </div>
                  </div>
                </div>
              </article>)}
            </div>
          </section>
        ))
      )}
    </div>
  </>;
};

const CustomersContent = ({ customers }) => <><div className="admin-content-heading"><div><p className="eyebrow">Loyalty and accounts</p><h2>Customers</h2></div></div><div className="customer-summary"><span><strong>{customers.length}</strong> registered customers</span><span><strong>{customers.filter((c) => c.loyalty_points > 0).length}</strong> with loyalty points</span><span><strong>{customers.reduce((sum, c) => sum + (c.loyalty_points || 0), 0).toLocaleString()}</strong> total points</span></div><div className="admin-table-wrap"><table className="admin-table customer-table"><thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Loyalty points</th><th>Joined</th></tr></thead><tbody>{customers.map((customer) => <tr key={customer.id || customer.email}><td><strong>{customer.full_name}</strong></td><td>{customer.email}</td><td>{customer.phone || '—'}</td><td>{customer.loyalty_points || 0} pts</td><td>{new Date(customer.created_at).toLocaleDateString()}</td></tr>)}{!customers.length && <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-faint)' }}>No customers yet</td></tr>}</tbody></table></div></>;

const RidersContent = ({ riders, onAdd, onRemove }) => <><div className="admin-content-heading"><div><p className="eyebrow">Delivery team</p><h2>Riders</h2></div><button className="admin-primary" onClick={onAdd}><FiPlus /> Add rider</button></div><div className="customer-summary"><span><strong>{riders.length}</strong> registered riders</span><span><strong>{riders.filter((r) => r.status === 'online').length}</strong> online now</span></div><div className="admin-rider-grid">{riders.map((rider) => <article className="admin-rider-row" key={rider.id}><div className="admin-rider-avatar">{rider.full_name?.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()}</div><div className="admin-rider-name"><strong>{rider.full_name}</strong><span>{rider.phone}</span></div><span className={`rider-online-status ${rider.status === 'online' ? 'online' : ''}`}>{rider.status === 'online' ? 'Online' : rider.status === 'on_break' ? 'On break' : 'Offline'}</span><button className="admin-remove-rider" onClick={() => { if (window.confirm(`Remove ${rider.full_name}?`)) onRemove(rider.id); }} aria-label={`Remove ${rider.full_name}`}><FiTrash2 /></button></article>)}</div></>;

const FleetMapContent = ({ token, api }) => (
  <div style={{ height: 'calc(100vh - 200px)', minHeight: '500px' }}>
    <AdminFleetMap token={token} api={api} />
  </div>
);

const REPORTS_PERIODS = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
];

const ReportsContent = ({ api, headers, addToast }) => {
  const [period, setPeriod] = useState('today');
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [month, setMonth] = useState(defaultMonth);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const kes = (value) => `KES ${Number(value || 0).toLocaleString('en-KE')}`;

  const fetchReport = useCallback(async (selected) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ period: selected });
      if (selected === 'month' && month) params.set('month', month);
      const res = await fetch(`${api}/reports?${params.toString()}`, { headers });
      if (!res.ok) throw new Error('Failed to load report');
      setReport(await res.json());
    } catch (err) {
      addToast(err.message || 'Failed to load report', 'error');
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [api, headers, addToast, month]);

  useEffect(() => { fetchReport(period); }, [period, month, fetchReport]);

  const downloadPdf = async () => {
    setDownloading(true);
    try {
      const pdfParams = new URLSearchParams({ period });
      if (period === 'month' && month) pdfParams.set('month', month);
      const res = await fetch(`${api}/reports/pdf?${pdfParams.toString()}`, { headers });
      if (!res.ok) throw new Error('Failed to generate the PDF');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `chateau254-${period}-${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      addToast('Report downloaded', 'success');
    } catch (err) {
      addToast(err.message || 'Download failed', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const summary = report?.summary;
  const previous = report?.previous;
  const change = summary && previous && previous.revenue > 0
    ? ((summary.revenue - previous.revenue) / previous.revenue) * 100
    : null;
  const peak = report?.series.length ? Math.max(...report.series.map((point) => point.revenue), 0) : 0;
  const peakScale = peak > 0 ? peak : 1;
  const hasOrders = Boolean(summary && summary.orders > 0);

  return <>
    <div className="admin-content-heading">
      <div><p className="eyebrow">Business intelligence</p><h2>Reports</h2></div>
      <button className="admin-primary" onClick={downloadPdf} disabled={downloading}><FiDownload /> {downloading ? 'Preparing…' : 'Download PDF'}</button>
    </div>

    <div className="admin-category-tabs">
      {REPORTS_PERIODS.map((option) => (
        <button key={option.value} className={`admin-category-tab ${period === option.value ? 'active' : ''}`} onClick={() => setPeriod(option.value)}>{option.label}</button>
      ))}
    </div>
    {period === 'month' && (
      <div className="admin-month-picker" style={{ marginTop: 10 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
          <FiCalendar size={14} />
          Select month:
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="admin-month-input"
          />
        </label>
      </div>
    )}

    {loading && <div className="admin-placeholder"><div className="admin-placeholder-icon"><FiBarChart2 /></div><h2>Loading report</h2><p>Pulling the latest figures</p></div>}

    {!loading && summary && <>
      <div className="admin-stats">
        <StatCard label="Revenue" value={kes(summary.revenue)} note={change === null ? `${report.label} to date` : `${change >= 0 ? 'Up' : 'Down'} ${Math.abs(change).toFixed(1)}% vs previous`} icon={FiBarChart2} tone="orange" />
        <StatCard label="Orders" value={summary.orders} note={`${summary.completed} completed`} icon={FiShoppingBag} tone="blue" />
        <StatCard label="Average Order" value={kes(summary.averageOrderValue)} note={`${summary.itemsSold} items sold`} icon={FiPackage} tone="green" />
        <StatCard label="New Customers" value={summary.newCustomers} note={`${summary.inProgress} orders in progress`} icon={FiUsers} tone="mint" />
      </div>

      {!hasOrders && <div className="admin-placeholder"><div className="admin-placeholder-icon"><FiBarChart2 /></div><h2>No orders {report.label.toLowerCase()}</h2><p>Once orders come in for this period the figures will appear here.</p></div>}

      {hasOrders && <>
        <section className="report-panel">
          <div className="report-panel-head"><h3>Revenue {report.granularity === 'hour' ? 'by hour' : 'by day'}</h3><span>Peak {kes(peak)}</span></div>
          <div className="report-chart">
            {report.series.map((point, index) => (
              <div className="report-chart-col" key={`${point.label}-${index}`} title={`${point.label} · ${point.orders} orders · ${kes(point.revenue)}`}>
                <div className="report-chart-bar" style={{ height: `${point.revenue > 0 ? Math.max((point.revenue / peakScale) * 100, 3) : 0}%` }} />
                <span className="report-chart-label">{point.label}</span>
              </div>
            ))}
          </div>
        </section>

        <div className="report-grid">
          <section className="report-panel">
            <div className="report-panel-head"><h3>Top items</h3></div>
            <div className="admin-table-wrap"><table className="admin-table">
              <thead><tr><th>Item</th><th>Qty</th><th>Revenue</th></tr></thead>
              <tbody>
                {report.topItems.map((item, index) => <tr key={`${item.name}-${index}`}><td>{item.name}</td><td>{item.quantity}</td><td>{kes(item.revenue)}</td></tr>)}
                {!report.topItems.length && <tr><td colSpan={3} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-faint)' }}>No items sold</td></tr>}
              </tbody>
            </table></div>
          </section>

          <section className="report-panel">
            <div className="report-panel-head"><h3>Orders by status</h3></div>
            <div className="admin-table-wrap"><table className="admin-table">
              <thead><tr><th>Status</th><th>Orders</th><th>Value</th></tr></thead>
              <tbody>
                {report.byStatus.map((row) => <tr key={row.status}><td>{row.status.replace(/_/g, ' ')}</td><td>{row.count}</td><td>{kes(row.revenue)}</td></tr>)}
                {!report.byStatus.length && <tr><td colSpan={3} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-faint)' }}>No orders</td></tr>}
              </tbody>
            </table></div>
          </section>
        </div>

        {report.categories.length > 0 && <section className="report-panel">
          <div className="report-panel-head"><h3>Sales by category</h3></div>
          <div className="admin-table-wrap"><table className="admin-table">
            <thead><tr><th>Category</th><th>Qty</th><th>Revenue</th></tr></thead>
            <tbody>{report.categories.map((row) => <tr key={row.category}><td>{row.category}</td><td>{row.quantity}</td><td>{kes(row.revenue)}</td></tr>)}</tbody>
          </table></div>
        </section>}
      </>}
    </>}
  </>;
};

const THEMES = [
  { value: 'christmas', label: 'Christmas Festive', desc: 'Holiday vibe with black bg, red, green & yellow flashing lights, falling snow & tree' },
  { value: 'black-gold', label: 'Black & Gold', desc: 'Signature midnight luxury dark rebrand with gold accents' },
  { value: '', label: 'Default (Cream & Burgundy)', desc: 'Original heritage cream and burgundy house style' },
];

const themePreview = (value) => {
  switch (value) {
    case 'black-gold':
      return (
        <div style={{ background: '#0b0a08', color: '#f6f1e6', padding: '6px 10px', borderRadius: 8, display: 'inline-flex', gap: 8, alignItems: 'center', border: '1px solid #3f382d' }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ffd700', boxShadow: '0 0 8px #ffd700' }} />
          <strong>Black & Gold</strong>
        </div>
      );
    case 'christmas':
      return (
        <div style={{ background: '#0b0a08', color: '#f6f1e6', padding: '6px 10px', borderRadius: 8, display: 'inline-flex', gap: 6, alignItems: 'center', border: '1px solid #b08d45' }}>
          <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: '#ff2222', boxShadow: '0 0 8px #ff0000' }} />
          <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: '#2ebd4e', boxShadow: '0 0 8px #2ebd4e' }} />
          <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: '#ffd700', boxShadow: '0 0 8px #ffd700' }} />
          <strong style={{ letterSpacing: '0.5px' }}>Christmas</strong>
        </div>
      );
    default:
      return (
        <div style={{ background: '#f7f3ef', color: '#211d1b', padding: '6px 10px', borderRadius: 8, display: 'inline-flex', gap: 8, alignItems: 'center', border: '1px solid #e9e1dc' }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#761329' }} />
          <strong>Cream & Burgundy</strong>
        </div>
      );
  }
};

const ThemeSettings = ({ theme, onThemeChange }) => {
  const { addToast } = useToast();
  const selected = theme || 'christmas';

  const handleSelect = (value) => {
    onThemeChange(value);
    addToast?.(value === 'christmas' ? 'Christmas theme activated — festive lights and falling snow on!' : `Theme switched to ${value || 'Default'}`, 'success', 2500);
  };

  return (
    <>
      <div className="admin-content-heading">
        <div>
          <p className="eyebrow">Appearance & Seasons</p>
          <h2>Theme Control</h2>
        </div>
      </div>
      <p style={{ marginBottom: 20, color: 'var(--text-muted)' }}>Choose the festive season theme for the restaurant. The Christmas theme maintains the luxury black background while adding animated red, green and yellow flashing lights, falling snowflakes, ribbons and Christmas tree decor.</p>
      <div className="admin-theme-grid">
        {THEMES.map((t) => {
          const active = selected === t.value || (!selected && t.value === 'christmas');
          return (
            <button key={t.value} className={`admin-theme-card ${active ? 'active' : ''}`} onClick={() => handleSelect(t.value)} aria-pressed={active} title={t.desc}>
              <div className="admin-theme-card-preview">{themePreview(t.value)}</div>
              <div className="admin-theme-card-info">
                <strong>{t.label}</strong>
                <span>{t.desc}</span>
              </div>
              {t.value === 'christmas' && <img src={XmasTree} alt="Christmas tree" className="admin-theme-card-tree" style={{ display: active ? 'block' : 'none' }} />}
              {active && <span className="admin-theme-active-badge">Active</span>}
            </button>
          );
        })}
      </div>
      {selected === 'christmas' && (
        <div className="admin-theme-note">
          <img src={fallingSnow} alt="snow" className="admin-theme-snow-img" style={{ width: 50, height: 'auto', opacity: 0.8, marginRight: 10 }} />
          <div>
            <strong>Christmas theme live</strong>
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-soft)' }}>
              Preserves the luxury black background with animated green, red and yellow flashing lights across the top, dual-layer falling snow with swaying snowflakes, and holiday tree accents.
            </p>
          </div>
        </div>
      )}
    </>
  );
};

const MenuEditor = ({ item, onSave, onClose }) => {
  const fileRef = useRef(null);
  const [preview, setPreview] = useState(item?.image || '');
  const [fileName, setFileName] = useState('');
  const [isConverting, setIsConverting] = useState(false);
  const menuType = item?.menuType || (item?.category === 'Wine' ? 'wine' : 'dine_in');
  const [selectedMenuType, setSelectedMenuType] = useState(menuType);

  const [selectedCategory, setSelectedCategory] = useState(item?.category || 'Meals');
  const [selectedSubcategory, setSelectedSubcategory] = useState(item?.subcategory || '');
  const [onOffer, setOnOffer] = useState(Boolean(item?.on_offer));
  const [offerText, setOfferText] = useState(item?.offer || '');
  const [saving, setSaving] = useState(false);
  const [basePrice, setBasePrice] = useState(item && selectedCategory === 'Wine' ? Math.round(Number(item?.price || 0) / (1.18 * 1.35)) : '');

  useEffect(() => {
    if (selectedCategory === 'Wine' && item) {
      setBasePrice(Math.round(Number(item?.price || 0) / (1.18 * 1.35)));
    } else if (selectedCategory !== 'Wine') {
      setBasePrice('');
    }
  }, [selectedCategory, item]);

  const MEAL_SUBCATEGORIES = ['Appetizers', 'Soups', 'Salads', 'Mains', 'Farinaceous Delicacies', 'Chateau Classics', 'Chateau Lunchbox', 'Bar Bites & Sandwiches', 'Platters & Boards', 'Desserts', 'Beverages', 'Fast Food', 'Combos'];
  const WINE_SUBCATEGORIES = ['Red', 'White', 'Rosé', 'Sparkling', 'Orange', 'Dessert'];
  const DRINK_SUBCATEGORIES = ['Hot', 'Cold', 'Alcoholic', 'Non-alcoholic'];
  const DESSERT_SUBCATEGORIES = ['Cakes', 'Ice Cream', 'Pastries', 'Other'];

  const subcategoryOptions = selectedCategory === 'Wine' ? WINE_SUBCATEGORIES : selectedCategory === 'Drinks' ? DRINK_SUBCATEGORIES : selectedCategory === 'Desserts' ? DESSERT_SUBCATEGORIES : MEAL_SUBCATEGORIES;
  const showWineFields = selectedCategory === 'Wine';

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    const url = URL.createObjectURL(file);
    setPreview(url);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result;
      const hidden = document.getElementById('menu-image-input');
      if (hidden) hidden.value = base64;
      setIsConverting(false);
    };
    reader.onerror = () => {
      setIsConverting(false);
      alert('Failed to read image file');
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    setPreview('');
    setFileName('');
    const hidden = document.getElementById('menu-image-input');
    if (hidden) hidden.value = '';
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleEditorSubmit = async (e) => {
    setSaving(true);
    try {
      await onSave(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="admin-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="admin-modal admin-modal--menu" onSubmit={handleEditorSubmit}>
        <button type="button" className="admin-modal-close" onClick={onClose} aria-label="Close modal">
          <FiX />
        </button>
        <div className="admin-modal-header">
          <span className="admin-modal-eyebrow">Catalog Management</span>
          <h2 className="admin-modal-title">{item ? 'Edit Menu Item' : 'Add Menu Item'}</h2>
        </div>

        <div className="admin-modal-form admin-menu-modal-form">
          <div className="admin-form-group">
            <label className="admin-field-label" htmlFor="menu-item-name">
              Item Name <span className="admin-field-required">*</span>
            </label>
            <input
              id="menu-item-name"
              name="name"
              defaultValue={item?.name || ''}
              placeholder="e.g. Herb Crusted Salmon, Ribeye Steak..."
              required
              className="admin-form-input"
            />
          </div>

          <div className="admin-form-grid-2">
            <div className="admin-form-group">
              <label className="admin-field-label" htmlFor="menu-item-category">Category</label>
              <select
                id="menu-item-category"
                name="category"
                defaultValue={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setSelectedSubcategory('');
                  if (e.target.value === 'Wine') setSelectedMenuType('wine');
                  else setSelectedMenuType((prev) => prev || 'dine_in');
                }}
                className="admin-form-select"
              >
                <option value="Meals">Meals</option>
                <option value="Wine">Wine</option>
                <option value="Drinks">Drinks</option>
                <option value="Desserts">Desserts</option>
              </select>
            </div>

            {selectedCategory === 'Wine' ? (
              <input type="hidden" name="menu_type" value="wine" />
            ) : (
              <div className="admin-form-group">
                <label className="admin-field-label" htmlFor="menu-item-type">Menu Type</label>
                <select
                  id="menu-item-type"
                  name="menu_type"
                  defaultValue={selectedMenuType}
                  onChange={(e) => setSelectedMenuType(e.target.value)}
                  className="admin-form-select"
                >
                  <option value="dine_in">Dine-In</option>
                  <option value="takeout">Take-Out</option>
                  <option value="lunchbox">Lunchbox</option>
                </select>
              </div>
            )}

            <div className="admin-form-group">
              <label className="admin-field-label" htmlFor="menu-item-subcategory">Subcategory</label>
              <select
                id="menu-item-subcategory"
                name="subcategory"
                defaultValue={selectedSubcategory}
                onChange={(e) => setSelectedSubcategory(e.target.value)}
                className="admin-form-select"
              >
                <option value="">-- Select subcategory --</option>
                {subcategoryOptions.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>

            {selectedCategory !== 'Wine' && (
              <div className="admin-form-group">
                <label className="admin-field-label" htmlFor="menu-item-price">
                  Price (KES) <span className="admin-field-required">*</span>
                </label>
                <input
                  id="menu-item-price"
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={item?.price || ''}
                  placeholder="e.g. 1500"
                  required
                  className="admin-form-input"
                />
              </div>
            )}
          </div>

          {selectedCategory === 'Wine' && (
            <div className="admin-wine-pricing-box">
              <div className="admin-form-group">
                <label className="admin-field-label" htmlFor="menu-wine-base-price">
                  Base Wholesale Price (KES) <span className="admin-field-required">*</span>
                </label>
                <input
                  id="menu-wine-base-price"
                  name="base_price"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue={basePrice}
                  onChange={(e) => setBasePrice(Number(e.target.value))}
                  placeholder="e.g. 2400"
                  required
                  className="admin-form-input"
                />
              </div>
              <div className="admin-wine-calc-card">
                <div className="admin-wine-calc-header">
                  <span>Price Formula</span>
                  <span className="admin-wine-calc-badge">Base × 1.18 VAT × 1.35 Margin</span>
                </div>
                <div className="admin-wine-calc-total">
                  <span>Final Catalog Price:</span>
                  <strong>KES {basePrice ? (Math.round((Number(basePrice) * 1.18 * 1.35) / 100) * 100).toLocaleString() : '0'}</strong>
                </div>
              </div>
            </div>
          )}

          <div className="admin-form-group">
            <label className="admin-field-label" htmlFor="menu-item-desc">Description</label>
            <textarea
              id="menu-item-desc"
              name="description"
              rows="3"
              defaultValue={item?.description || ''}
              placeholder="Short description, taste notes, or preparation details shown on menu cards..."
              className="admin-form-textarea"
            />
          </div>

          <div className="admin-form-group">
            <label className="admin-field-label" htmlFor="menu-item-sides">Sides</label>
            <textarea
              id="menu-item-sides"
              name="sides"
              rows="3"
              defaultValue={item?.sides || ''}
              placeholder="Sides / accompaniments (one per line or comma-separated)..."
              className="admin-form-textarea"
            />
          </div>

          {showWineFields && (
            <div className="admin-wine-fields-card">
              <div className="admin-card-section-title">Wine Attributes</div>
              <div className="admin-form-grid-3">
                <div className="admin-form-group">
                  <label className="admin-field-label" htmlFor="menu-wine-type">Wine Type</label>
                  <select
                    id="menu-wine-type"
                    name="wine_type"
                    defaultValue={item?.wineType || item?.wine_type || ''}
                    className="admin-form-select"
                  >
                    <option value="">-- Select type --</option>
                    <option value="Red">Red</option>
                    <option value="White">White</option>
                    <option value="Rosé">Rosé</option>
                    <option value="Sparkling">Sparkling</option>
                    <option value="Orange">Orange</option>
                    <option value="Dessert">Dessert</option>
                  </select>
                </div>
                <div className="admin-form-group">
                  <label className="admin-field-label" htmlFor="menu-wine-grape">Grape</label>
                  <input
                    id="menu-wine-grape"
                    name="grape"
                    defaultValue={item?.grape || ''}
                    placeholder="e.g. Cabernet Sauvignon"
                    className="admin-form-input"
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-field-label" htmlFor="menu-wine-region">Region</label>
                  <input
                    id="menu-wine-region"
                    name="region"
                    defaultValue={item?.region || ''}
                    placeholder="e.g. Stellenbosch, Bordeaux"
                    className="admin-form-input"
                  />
                </div>
              </div>
            </div>
          )}

          <div className={`admin-offer-card ${onOffer ? 'is-active' : ''}`}>
            <label className="admin-switch-container">
              <div className="admin-switch-info">
                <span className="admin-switch-title">Promotional Offer</span>
                <span className="admin-switch-desc">Display a promotional banner or discount badge on this item</span>
              </div>
              <div className="admin-switch-wrapper">
                <input
                  type="checkbox"
                  name="on_offer"
                  checked={onOffer}
                  onChange={(e) => setOnOffer(e.target.checked)}
                  className="admin-switch-input"
                />
                <span className="admin-switch-slider"></span>
              </div>
            </label>
            {onOffer && (
              <div className="admin-offer-input-wrap">
                <label className="admin-field-label" htmlFor="menu-item-offer">Offer Badge Text</label>
                <input
                  id="menu-item-offer"
                  name="offer"
                  value={offerText}
                  onChange={(e) => setOfferText(e.target.value)}
                  placeholder="e.g. 10% Off, Chef's Special, Happy Hour..."
                  className="admin-form-input"
                />
              </div>
            )}
          </div>

          <div className="admin-photo-card">
            <label className="admin-field-label">Item Photography</label>
            <input id="menu-image-input" name="image" type="hidden" defaultValue={item?.image || ''} />
            <input
              ref={fileRef}
              name="image_file"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={isConverting}
              style={{ display: 'none' }}
            />
            <div className="admin-upload-controls">
              <button
                type="button"
                className="admin-upload-button"
                onClick={() => fileRef.current?.click()}
                disabled={isConverting}
              >
                <FiUpload /> {isConverting ? 'Processing image...' : (fileName || (preview ? 'Change image' : 'Choose image'))}
              </button>
              {preview && (
                <button
                  type="button"
                  className="admin-upload-clear"
                  onClick={clearImage}
                  disabled={isConverting}
                >
                  <FiTrash2 /> Remove
                </button>
              )}
            </div>
            {preview && (
              <div className="admin-image-preview-frame">
                <img src={preview} alt="Preview" onError={(e) => { e.target.style.display = 'none'; }} />
              </div>
            )}
          </div>
        </div>

        <div className="admin-modal-actions">
          <button
            type="button"
            className="admin-modal-cancel"
            onClick={onClose}
            disabled={isConverting || saving}
          >
            Cancel
          </button>
          <button
            className="admin-primary admin-modal-submit"
            type="submit"
            disabled={isConverting || saving}
          >
            {saving ? (
              <>
                <FiSave /> Saving item...
              </>
            ) : (
              <>
                <FiSave /> {item ? 'Save Changes' : 'Add Menu Item'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

const RiderEditor = ({ onSave, onClose }) => <div className="admin-modal-backdrop"><form className="admin-modal" onSubmit={onSave}><button type="button" className="admin-modal-close" onClick={onClose}><FiX /></button><p className="eyebrow">Delivery team</p><h2>Add rider</h2><label>Full name<input name="name" placeholder="Peter Banda" required /></label><label>Phone number<input name="phone" type="tel" placeholder="0712 987 654" required /></label><button className="admin-primary" type="submit"><FiSave /> Add rider</button></form></div>;

const ReservationsContent = ({ bookings, tables, customers = [], onAssignTable, onUnassignTable, formatTime }) => {
  const [filter, setFilter] = useState('all');
  const [assigningId, setAssigningId] = useState(null);
  const availableTables = tables.filter((t) => t.status === 'available');
  const filtered = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);
  const counts = { pending: bookings.filter((b) => b.status === 'pending').length, confirmed: bookings.filter((b) => b.status === 'confirmed').length, seated: bookings.filter((b) => b.status === 'seated').length, completed: bookings.filter((b) => b.status === 'completed').length, cancelled: bookings.filter((b) => b.status === 'cancelled').length };
  const filters = [
    { label: 'All reservations', value: 'all', count: bookings.length },
    { label: 'Pending', value: 'pending', count: counts.pending },
    { label: 'Confirmed', value: 'confirmed', count: counts.confirmed },
    { label: 'Seated', value: 'seated', count: counts.seated },
    { label: 'Completed', value: 'completed', count: counts.completed },
    { label: 'Cancelled', value: 'cancelled', count: counts.cancelled },
  ];

  const cleanGuestNotes = (notes) => {
    if (!notes) return '';
    return notes
      .replace(/Phone:\s*[^\n\r]+(\r?\n)?/gi, '')
      .replace(/Selected items:\s*[^\n\r]+(\r?\n)?/gi, '')
      .trim();
  };

  return <><div className="admin-content-heading"><div><p className="eyebrow">Table reservations</p><h2>Reservations</h2></div></div>
    <section className="admin-orders-panel admin-reservations-panel" aria-label="Reservations list">
      <div className="admin-orders-toolbar">
        <div className="admin-order-filters" role="group" aria-label="Filter reservations by status">
          {filters.map(({ label, value, count }) => <button key={value} type="button" className={filter === value ? 'active' : ''} onClick={() => setFilter(value)} aria-pressed={filter === value}>
            {label}<span>{count}</span>
          </button>)}
        </div>
        <p className="admin-orders-count">Showing <strong>{filtered.length}</strong> of <strong>{bookings.length}</strong> reservations</p>
      </div>
      {filtered.length ? <div className="admin-order-cards admin-reservation-cards">
        {filtered.map((booking) => {
          const guestName = booking.customer_name || 'Guest';
          const statusLabel = booking.status?.replace(/_/g, ' ') || 'Unknown';
          const diningDate = booking.dining_time ? new Date(booking.dining_time).toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short' }) : 'Date not set';
          const rawPhone = booking.customer_phone || (booking.notes?.match(/Phone:\s*([^\n\r]+)/i)?.[1]) || booking.phone || '';
          const isMember = Boolean(
            booking.is_member ||
            booking.user_id ||
            (rawPhone && customers.some((c) => {
              if (!c.phone) return false;
              const cDigits = c.phone.replace(/[^0-9]/g, '');
              const bDigits = rawPhone.replace(/[^0-9]/g, '');
              return cDigits && bDigits && (cDigits === bDigits || (cDigits.length >= 9 && bDigits.length >= 9 && cDigits.slice(-9) === bDigits.slice(-9)));
            }))
          );
          const guestNote = cleanGuestNotes(booking.notes);

          return <article className="admin-order-card admin-reservation-card" key={booking.id}>
            <header className="admin-order-card-header">
              <div className="admin-order-id"><span>RESERVATION</span><strong>#{booking.id.slice(0, 8)}</strong></div>
              <span className={`admin-order-status status-${booking.status || 'unknown'}`}><i />{statusLabel}</span>
            </header>
            <div className="admin-order-customer admin-reservation-customer">
              <span className="admin-order-customer-avatar"><FiUser /></span>
              <div className="admin-reservation-customer-info">
                <div className="admin-reservation-customer-top">
                  <strong>{guestName}</strong>
                  <span className={`admin-member-badge ${isMember ? 'is-member' : 'is-guest'}`}>
                    {isMember ? 'Member' : 'Guest'}
                  </span>
                </div>
                {rawPhone ? (
                  <div className="admin-reservation-phone">
                    <FiPhone />
                    <a href={`tel:${rawPhone}`}>{rawPhone}</a>
                  </div>
                ) : (
                  <div className="admin-reservation-phone admin-reservation-phone--none">
                    <FiPhone />
                    <span>No phone provided</span>
                  </div>
                )}
                <span className="admin-reservation-party-desc">Reservation for {booking.party_size} {Number(booking.party_size) === 1 ? 'guest' : 'guests'}</span>
              </div>
            </div>
            <div className="admin-order-summary">
              <div><span>Party size</span><strong>{booking.party_size} <small>{Number(booking.party_size) === 1 ? 'guest' : 'guests'}</small></strong></div>
              <div><span>Seating</span><strong className="admin-reservation-table-name">{booking.table_number ? `Table ${booking.table_number}` : 'Unassigned'}</strong></div>
            </div>
            <div className="admin-reservation-details">
              <div><FiCalendar /><span>{diningDate}</span><strong>{formatTime(booking.dining_time)}</strong></div>
              {booking.preferred_item && <div><FiGift /><span>Preference</span><strong>{booking.preferred_item}</strong></div>}
            </div>
            {guestNote ? <p className="admin-reservation-notes"><strong>Guest note</strong>{guestNote}</p> : null}
            <footer className="admin-order-card-footer">
              <div className="admin-order-time"><span>Booked {booking.created_at ? new Date(booking.created_at).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' }) : '—'}</span></div>
              <div className="admin-order-actions">
                {!booking.table_id && assigningId === booking.id && availableTables.length > 0 && booking.status !== 'completed' && <>
                  <select className="admin-order-rider" aria-label={`Choose a table for reservation ${booking.id.slice(0, 8)}`} value="" onChange={(e) => { if (e.target.value) onAssignTable(booking.id, e.target.value); setAssigningId(null); }}>
                    <option value="">Choose table</option>
                    {availableTables.map((table) => <option key={table.id} value={table.id}>Table {table.table_number} · {table.capacity} seats</option>)}
                  </select>
                  <button type="button" className="admin-order-reject" onClick={() => setAssigningId(null)}>Cancel</button>
                </>}
                {!booking.table_id && assigningId !== booking.id && availableTables.length > 0 && booking.status !== 'completed' && <button type="button" className="admin-order-accept" onClick={() => setAssigningId(booking.id)}>Assign table</button>}
                {booking.table_id && booking.status !== 'completed' && <button type="button" className="admin-order-reject" onClick={() => onUnassignTable(booking.id)}>Release table</button>}
                {!booking.table_id && availableTables.length === 0 && booking.status !== 'completed' && <span className="admin-order-no-action">No tables available</span>}
                {booking.status === 'completed' && <span className="admin-order-no-action" style={{ color: 'var(--success-strong, #2e7d32)', fontWeight: 600 }}>Completed</span>}
              </div>
            </footer>
          </article>;
        })}
      </div> : <div className="admin-orders-empty"><span><FiCalendar /></span><strong>No {filter === 'all' ? '' : `${filters.find((item) => item.value === filter)?.label.toLowerCase()} `}reservations found</strong><p>Reservations matching this view will appear here.</p></div>}
    </section></>;
};

const TablesContent = ({ tables, setEditingTable, onDelete, onUpdateStatus }) => {
  const [filter, setFilter] = useState('all');

  const counts = {
    total: tables.length,
    available: tables.filter((t) => t.status === 'available').length,
    reserved: tables.filter((t) => t.status === 'reserved').length,
    occupied: tables.filter((t) => t.status === 'occupied').length,
    totalCapacity: tables.reduce((sum, t) => sum + Number(t.capacity || 0), 0),
  };

  const filtered = filter === 'all' ? tables : tables.filter((t) => t.status === filter);

  return (
    <>
      <div className="admin-content-heading">
        <div>
          <p className="eyebrow">Restaurant floor & seating</p>
          <h2>Tables Management</h2>
        </div>
        <button className="admin-primary" onClick={() => setEditingTable(true)}>
          <FiPlus /> Add table
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="admin-tables-summary">
        <div className="admin-tables-stat-card">
          <div className="admin-tables-stat-icon total"><FiTable /></div>
          <div>
            <span>Total Tables</span>
            <strong>{counts.total}</strong>
          </div>
        </div>
        <div className="admin-tables-stat-card">
          <div className="admin-tables-stat-icon available"><FiCheckCircle /></div>
          <div>
            <span>Available</span>
            <strong>{counts.available}</strong>
          </div>
        </div>
        <div className="admin-tables-stat-card">
          <div className="admin-tables-stat-icon reserved"><FiClock /></div>
          <div>
            <span>Reserved</span>
            <strong>{counts.reserved}</strong>
          </div>
        </div>
        <div className="admin-tables-stat-card">
          <div className="admin-tables-stat-icon occupied"><FiUsers /></div>
          <div>
            <span>Occupied</span>
            <strong>{counts.occupied}</strong>
          </div>
        </div>
        <div className="admin-tables-stat-card">
          <div className="admin-tables-stat-icon capacity"><FiUser /></div>
          <div>
            <span>Total Capacity</span>
            <strong>{counts.totalCapacity} seats</strong>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="admin-tabs" style={{ marginBottom: '20px' }}>
        <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
          All Tables ({counts.total})
        </button>
        <button className={filter === 'available' ? 'active' : ''} onClick={() => setFilter('available')}>
          Available ({counts.available})
        </button>
        <button className={filter === 'reserved' ? 'active' : ''} onClick={() => setFilter('reserved')}>
          Reserved ({counts.reserved})
        </button>
        <button className={filter === 'occupied' ? 'active' : ''} onClick={() => setFilter('occupied')}>
          Occupied ({counts.occupied})
        </button>
      </div>

      {/* Tables Grid */}
      {filtered.length > 0 ? (
        <div className="admin-tables-grid">
          {filtered
            .slice()
            .sort((a, b) => Number(a.table_number) - Number(b.table_number))
            .map((table) => {
              return (
                <article className={`admin-table-card status-${table.status}`} key={table.id}>
                  <div className="admin-table-card-top">
                    <div className="admin-table-badge">
                      <FiTable className="admin-table-badge-icon" />
                      <span>Table {table.table_number}</span>
                    </div>
                    <span className={`admin-table-status-pill ${table.status}`}>
                      {table.status}
                    </span>
                  </div>

                  <div className="admin-table-card-middle">
                    <div className="admin-table-capacity-tag">
                      <FiUsers size={14} />
                      <span>Seats {table.capacity} {table.capacity === 1 ? 'Guest' : 'Guests'}</span>
                    </div>
                    <div className="admin-table-visual">
                      <div className="admin-table-visual-plate">
                        <span>T-{table.table_number}</span>
                      </div>
                      <div className="admin-table-seats-wrap">
                        {Array.from({ length: Math.min(Number(table.capacity) || 2, 8) }).map((_, i) => (
                          <span key={i} className="admin-table-seat-dot" />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="admin-table-card-footer">
                    <div className="admin-table-status-wrap">
                      <label className="admin-table-status-label">Status:</label>
                      <select
                        className={`admin-table-status-select ${table.status}`}
                        value={table.status}
                        onChange={(e) => onUpdateStatus(table.id, e.target.value)}
                      >
                        <option value="available">Available</option>
                        <option value="reserved">Reserved</option>
                        <option value="occupied">Occupied</option>
                      </select>
                    </div>

                    <div className="admin-table-actions">
                      <button
                        type="button"
                        className="admin-table-action-btn edit"
                        onClick={() => setEditingTable(table)}
                        aria-label={`Edit Table ${table.table_number}`}
                        title="Edit Table"
                      >
                        <FiEdit2 />
                      </button>
                      <button
                        type="button"
                        className="admin-table-action-btn delete"
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete Table ${table.table_number}?`)) {
                            onDelete(table.id);
                          }
                        }}
                        aria-label={`Delete Table ${table.table_number}`}
                        title="Delete Table"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
        </div>
      ) : (
        <div className="admin-placeholder">
          <div className="admin-placeholder-icon">
            <FiTable />
          </div>
          <h2>No tables found</h2>
          <p>
            {filter !== 'all'
              ? `There are currently no tables marked as "${filter}".`
              : 'Add tables to manage your dining floor reservations.'}
          </p>
        </div>
      )}
    </>
  );
};

const TableEditor = ({ table, onSave, onClose }) => (
  <div className="admin-modal-backdrop">
    <form className="admin-modal" onSubmit={onSave}>
      <button type="button" className="admin-modal-close" onClick={onClose}>
        <FiX />
      </button>
      <p className="eyebrow">Floor plan</p>
      <h2>{table ? 'Edit table' : 'Add table'}</h2>
      <label>
        Table number
        <input name="table_number" type="number" min="1" defaultValue={table?.table_number || ''} required />
      </label>
      <label>
        Seating capacity
        <input name="capacity" type="number" min="1" max="20" defaultValue={table?.capacity || '2'} required />
      </label>
      <button className="admin-primary" type="submit">
        <FiSave /> Save table
      </button>
    </form>
  </div>
);


const PromotionsContent = ({ api, headers, addToast }) => {
  const [promotions, setPromotions] = useState([]);
  const [editingPromo, setEditingPromo] = useState(null);
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const [form, setForm] = useState({ title: '', message: '', image_url: '', link_url: '', is_active: true, priority: 0, starts_at: '', ends_at: '' });
  const [preview, setPreview] = useState('');
  const [fileName, setFileName] = useState('');
  const fileRef = useRef(null);

  const fetchPromotions = useCallback(async () => {
    const res = await fetch(`${api}/promotions?all=true`, { headers });
    if (!res.ok) throw new Error('Failed to load promotions');
    const data = await res.json();
    setPromotions(data.promotions || []);
  }, [api, headers]);

  useEffect(() => { fetchPromotions(); }, [fetchPromotions]);

  const resetForm = () => {
    setEditingPromo(null);
    setForm({ title: '', message: '', image_url: '', link_url: '', is_active: true, priority: 0, starts_at: '', ends_at: '' });
    setPreview('');
    setFileName('');
  };

  const openEditor = (promo) => {
    if (promo) {
      setEditingPromo(promo);
      setForm({
        title: promo.title || '',
        message: promo.message || '',
        image_url: promo.image_url || '',
        link_url: promo.link_url || '',
        is_active: promo.is_active,
        priority: promo.priority || 0,
        starts_at: promo.starts_at ? promo.starts_at.slice(0, 16) : '',
        ends_at: promo.ends_at ? promo.ends_at.slice(0, 16) : '',
      });
      setPreview(promo.image_url || '');
      setFileName('');
    } else {
      resetForm();
    }
    setIsPromoModalOpen(true);
  };

  const closePromoModal = () => {
    setIsPromoModalOpen(false);
    resetForm();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    const url = URL.createObjectURL(file);
    setPreview(url);
    setFileName(file.name);
    setForm((prev) => ({ ...prev, image_url: '' }));
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch(`${api}/promotions/upload`, { method: 'POST', headers: { Authorization: headers.Authorization }, body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setForm((prev) => ({ ...prev, image_url: data.imageUrl }));
      setPreview(data.imageUrl);
    } catch (err) {
      addToast(err.message || 'Image upload failed', 'error');
    }
  };

  const clearImage = () => {
    if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    setPreview('');
    setFileName('');
    setForm((prev) => ({ ...prev, image_url: '' }));
    if (fileRef.current) fileRef.current.value = '';
  };

  const savePromotion = async (e) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      message: form.message,
      image_url: form.image_url || null,
      link_url: form.link_url || null,
      is_active: form.is_active,
      priority: Number(form.priority || 0),
      starts_at: form.starts_at || null,
      ends_at: form.ends_at || null,
    };
    try {
      const url = editingPromo ? `${api}/promotions/${editingPromo.id}` : `${api}/promotions`;
      const res = await fetch(url, {
        method: editingPromo ? 'PATCH' : 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to save promotion');
      addToast(editingPromo ? 'Promotion updated' : 'Promotion created', 'success');
      resetForm();
      setIsPromoModalOpen(false);
      await fetchPromotions();
    } catch (err) {
      addToast(err.message || 'Save failed', 'error');
    }
  };

  const deletePromotion = async (id) => {
    if (!window.confirm('Delete this promotion?')) return;
    try {
      const res = await fetch(`${api}/promotions/${id}`, { method: 'DELETE', headers });
      if (!res.ok) throw new Error('Failed to delete promotion');
      addToast('Promotion deleted', 'success');
      await fetchPromotions();
    } catch (err) {
      addToast(err.message || 'Delete failed', 'error');
    }
  };

  return (
    <>
      <div className="admin-content-heading"><div><p className="eyebrow">Marketing</p><h2>Promotions</h2></div><button className="admin-primary" onClick={() => openEditor(null)}><FiPlus /> New promotion</button></div>
      <div className="admin-menu-grid">
        {promotions.map((promo) => (
          <article className="admin-menu-card" key={promo.id}>
            <div className="admin-menu-card-body">
              <div className="admin-menu-card-top">
                <div className="admin-menu-card-icon"><FiGift /></div>
                <div className="admin-menu-card-info">
                  <strong className="admin-menu-card-name">{promo.title || 'Untitled promotion'}</strong>
                  <span className="admin-menu-card-category">{promo.is_active ? 'Active' : 'Inactive'} · Priority {promo.priority || 0}</span>
                </div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <span className={`admin-menu-card-availability ${promo.is_active ? 'available' : 'unavailable'}`}>{promo.is_active ? 'Active' : 'Inactive'}</span>
                </div>
              </div>
              <p className="admin-menu-card-description">{promo.message}</p>
              {(promo.image_url || preview) && <img className="admin-modal-image-preview" src={promo.image_url || preview} alt={promo.title || 'Promo'} onError={(e) => { e.target.style.display = 'none'; }} />}
              <div className="admin-menu-card-footer">
                <small>{promo.starts_at ? new Date(promo.starts_at).toLocaleString() : ''} {promo.ends_at ? '→ ' + new Date(promo.ends_at).toLocaleString() : ''}</small>
                <div className="admin-menu-card-actions">
                  <button onClick={() => openEditor(promo)} aria-label={`Edit ${promo.title || 'promotion'}`} title="Edit"><FiEdit2 /></button>
                  <button onClick={() => deletePromotion(promo.id)} aria-label={`Delete ${promo.title || 'promotion'}`} title="Delete"><FiTrash2 /></button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
      {!promotions.length && <div className="admin-placeholder"><div className="admin-placeholder-icon"><FiGift /></div><h2>No promotions yet</h2><p>Create your first promotional banner.</p></div>}

      {isPromoModalOpen && (
        <div className="admin-modal-backdrop">
          <form className="admin-modal" onSubmit={savePromotion}>
            <button type="button" className="admin-modal-close" onClick={closePromoModal}><FiX /></button>
            <p className="eyebrow">Marketing</p>
            <h2>{editingPromo ? 'Edit promotion' : 'New promotion'}</h2>
            <div className="admin-modal-form">
              <label>Title<input style={{color: "white"}} name="title" value={form.title} onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))} /></label>
              <label>Message<textarea name="message" rows="3" value={form.message} onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))} required /></label>
              <label>Image<input id="promo-image-input" name="image" type="hidden" value={form.image_url} />
                <div className="admin-upload-row">
                  <button type="button" className="admin-upload-button" onClick={() => fileRef.current?.click()}>
                    <FiUpload /> {fileName || 'Choose image'}
                  </button>
                  {preview && <button type="button" className="admin-upload-clear" onClick={clearImage}>Remove</button>}
                </div>
                <input ref={fileRef} name="image_file" type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
                {preview && <img className="admin-modal-image-preview" src={preview} alt="Preview" onError={(e) => { e.target.style.display = 'none'; }} />}
              </label>
              <label>Link URL<input name="link_url" value={form.link_url} onChange={(e) => setForm((prev) => ({ ...prev, link_url: e.target.value }))} placeholder="https://..." /></label>
              <label>Priority<input name="priority" type="number" value={form.priority} onChange={(e) => setForm((prev) => ({ ...prev, priority: e.target.value }))} /></label>
              <label>Starts<input name="starts_at" type="datetime-local" value={form.starts_at} onChange={(e) => setForm((prev) => ({ ...prev, starts_at: e.target.value }))} /></label>
              <label>Ends<input name="ends_at" type="datetime-local" value={form.ends_at} onChange={(e) => setForm((prev) => ({ ...prev, ends_at: e.target.value }))} /></label>
              <label className="admin-toggle-label"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))} /> Active</label>
            </div>
            <button className="admin-primary" type="submit"><FiSave /> Save promotion</button>
          </form>
        </div>
      )}
    </>
  );
};

const CommunicationsContent = ({ api, headers, addToast, customers }) => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const [recipientCount, setRecipientCount] = useState(0);

  useEffect(() => {
    setRecipientCount(customers?.length || 0);
  }, [customers]);

  const handleSend = async (event) => {
    event.preventDefault();
    if (!subject.trim() || !message.trim()) {
      addToast?.('Subject and message are required', 'error', 3000);
      return;
    }
    setSending(true);
    setResult(null);
    try {
      const res = await fetch(`${api}/communications/broadcast`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ subject: subject.trim(), message: message.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Broadcast failed');
      setResult(data);
      addToast?.(`Broadcast sent: ${data.sent} of ${data.total} customers`, 'success', 5000);
    } catch (err) {
      addToast?.(err.message || 'Failed to send broadcast', 'error', 4000);
    } finally {
      setSending(false);
    }
  };

  const trimmedSubject = subject.trim();
  const trimmedMessage = message.trim();
  const canClear = Boolean(subject || message || result);

  const handleClear = () => {
    setSubject('');
    setMessage('');
    setResult(null);
  };

  return (
    <div className="admin-comms">
      <div className="admin-content-heading admin-comms-heading">
        <div>
          <p className="eyebrow">Customer communications</p>
          <h2>Broadcast email</h2>
        </div>
        <div className="admin-comms-audience-badge" title="Customers on file">
          <FiUsers aria-hidden="true" />
          <span><strong>{recipientCount}</strong> {recipientCount === 1 ? 'recipient' : 'recipients'}</span>
        </div>
      </div>

      <div className="admin-comms-layout">
        <div className="admin-comms-main">
          <section className="admin-comms-card">
            <div className="admin-comms-card-head">
              <div className="admin-comms-card-title">
                <span className="admin-comms-icon-badge" aria-hidden="true">
                  <FiMail />
                </span>
                <div>
                  <h3>Compose broadcast</h3>
                  <p>Send a direct announcement to every customer with an email on file.</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSend} className="admin-form admin-broadcast-form" noValidate>
              <div className="admin-form-row">
                <div className="admin-form-label-row">
                  <label htmlFor="broadcast-subject" className="admin-form-label">Subject</label>
                  <span className="admin-form-counter">{subject.length} chars</span>
                </div>
                <input
                  id="broadcast-subject"
                  type="text"
                  name="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. New winter wine arrivals at Château254"
                  required
                  className="admin-form-input"
                />
              </div>

              <div className="admin-form-row">
                <div className="admin-form-label-row">
                  <label htmlFor="broadcast-message" className="admin-form-label">Message</label>
                  <span className="admin-form-counter">{message.length} chars</span>
                </div>
                <textarea
                  id="broadcast-message"
                  name="message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your custom message to all customers..."
                  rows={10}
                  required
                  className="admin-form-input admin-form-textarea"
                />
                <small className="admin-form-hint">
                  <FiInfo aria-hidden="true" />
                  <span>Plain text only. Line breaks are preserved and sent to all {recipientCount} {recipientCount === 1 ? 'customer' : 'customers'} with an email on file.</span>
                </small>
              </div>

              <div className="admin-form-actions">
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!canClear || sending}
                  className="admin-filter admin-comms-clear-btn"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  disabled={sending || !recipientCount}
                  className={`admin-primary admin-comms-send-btn ${sending || !recipientCount ? 'is-disabled' : ''}`}
                >
                  <FiSend aria-hidden="true" />
                  <span>{sending ? 'Sending…' : `Send to ${recipientCount} ${recipientCount === 1 ? 'customer' : 'customers'}`}</span>
                </button>
              </div>
            </form>
          </section>

          {result && (
            <section className={`admin-result-panel ${result.failed > 0 ? 'has-errors' : 'is-success'}`} aria-live="polite">
              <div className="admin-result-header">
                <span className="admin-result-icon" aria-hidden="true">
                  {result.failed > 0 ? <FiAlertCircle /> : <FiCheckCircle />}
                </span>
                <div>
                  <h3>Broadcast results</h3>
                  <p>
                    {result.failed > 0
                      ? `Completed with ${result.failed} failed ${result.failed === 1 ? 'delivery' : 'deliveries'}.`
                      : 'All queued messages were sent successfully.'}
                  </p>
                </div>
              </div>

              <div className="admin-result-stats">
                <div className="admin-result-stat is-total">
                  <strong>{result.total}</strong>
                  <span>Total customers</span>
                </div>
                <div className="admin-result-stat is-sent">
                  <strong>{result.sent}</strong>
                  <span>Sent</span>
                </div>
                {result.failed > 0 && (
                  <div className="admin-result-stat is-failed">
                    <strong>{result.failed}</strong>
                    <span>Failed</span>
                  </div>
                )}
              </div>

              {result.errors?.length > 0 && (
                <div className="admin-result-errors">
                  <h4>Failed deliveries ({result.errors.length})</h4>
                  <ul>
                    {result.errors.map((err, i) => (
                      <li key={i}>
                        <span className="admin-result-error-email">{err.email}</span>
                        <span className="admin-result-error-msg">{err.error}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
        </div>

        <aside className="admin-comms-aside">
          <section className="admin-comms-card admin-comms-preview-card">
            <div className="admin-comms-card-head">
              <div className="admin-comms-card-title">
                <div>
                  <h3>Live preview</h3>
                  <p>How your plain-text broadcast will read.</p>
                </div>
              </div>
              <span className="admin-comms-pill">Plain text</span>
            </div>

            <div className="admin-comms-envelope">
              <div className="admin-comms-envelope-row">
                <span className="admin-comms-envelope-key">To</span>
                <span className="admin-comms-envelope-val">
                  All customers ({recipientCount})
                </span>
              </div>
              <div className="admin-comms-envelope-row">
                <span className="admin-comms-envelope-key">Subject</span>
                <span className={`admin-comms-envelope-val ${trimmedSubject ? 'is-subject' : 'is-placeholder'}`}>
                  {trimmedSubject || 'Your email subject will appear here'}
                </span>
              </div>
            </div>

            <div className={`admin-comms-preview-body ${trimmedMessage ? '' : 'is-placeholder'}`}>
              {trimmedMessage || 'Start typing a message to preview it before sending to your customers.'}
            </div>
          </section>

          <section className="admin-comms-card admin-comms-tips-card">
            <h3>Before you send</h3>
            <ul className="admin-comms-tips">
              <li>
                <FiCheckCircle aria-hidden="true" />
                <span>Keep the subject line concise so it reads clearly on mobile inboxes.</span>
              </li>
              <li>
                <FiCheckCircle aria-hidden="true" />
                <span>Use blank lines between paragraphs — all newlines are preserved in delivery.</span>
              </li>
              <li>
                <FiCheckCircle aria-hidden="true" />
                <span>Double-check dates, pricing, and links; broadcasts cannot be recalled once sent.</span>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
};

export default AdminDashboard;


const StaffContent = ({ staff, api, headers, onRefresh }) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('staff');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const add = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg('');
    try {
      const res = await fetch(`${api}/staff`, { method: 'POST', headers, body: JSON.stringify({ name, email, role, phone }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      setMsg(`Added ${data.staff.full_name} as ${role}. Temporary password: ${data.temporaryPassword}`);
      setName(''); setEmail(''); setRole('staff'); setPhone(''); setOpen(false);
      onRefresh();
    } catch (err) { setMsg(err.message); }
    finally { setBusy(false); }
  };
  const remove = async (id) => {
    if (!window.confirm('Remove this staff member?')) return;
    await fetch(`${api}/staff/${id}`, { method: 'DELETE', headers });
    onRefresh();
  };
  return (
    <>
      <div className="admin-content-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><p className="eyebrow">Team</p><h2>Staff</h2></div>
        <button className="admin-primary" onClick={() => { setMsg(''); setOpen(true); }}><FiPlus /> Add staff</button>
      </div>
      {msg && !open && <p style={{ marginBottom: 12, color: 'var(--text-muted)' }}>{msg}</p>}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th></th></tr></thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id}>
                <td><strong>{s.full_name}</strong></td>
                <td>{s.email}</td>
                <td style={{ textTransform: 'capitalize' }}>{(s.roles || []).join(', ')}</td>
                <td>{new Date(s.created_at).toLocaleDateString()}</td>
                <td><button onClick={() => remove(s.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger, #e55)' }}><FiTrash2 /></button></td>
              </tr>
            ))}
            {!staff.length && <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-faint)' }}>No staff yet</td></tr>}
          </tbody>
        </table>
      </div>
      {open && (
        <div className="admin-modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget && !busy) setOpen(false); }}>
          <form className="admin-modal admin-modal--staff" onSubmit={add}>
            <button type="button" className="admin-modal-close" onClick={() => setOpen(false)} aria-label="Close modal" disabled={busy}>
              <FiX />
            </button>
            <div className="admin-modal-header">
              <span className="admin-modal-eyebrow">Team Management</span>
              <h2 className="admin-modal-title">Add Staff Member</h2>
            </div>

            <div className="admin-modal-form admin-staff-modal-form">
              {msg && <p className="admin-staff-form-message" role="alert">{msg}</p>}
              <div className="admin-form-group">
                <label className="admin-field-label" htmlFor="staff-full-name">Full Name <span className="admin-field-required">*</span></label>
                <input id="staff-full-name" className="admin-form-input" placeholder="e.g. Peter Banda" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
              </div>
              <div className="admin-form-group">
                <label className="admin-field-label" htmlFor="staff-email">Email Address <span className="admin-field-required">*</span></label>
                <input id="staff-email" className="admin-form-input" placeholder="name@chateau254.co.ke" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              </div>
              {role === 'rider' && (
                <div className="admin-form-group">
                  <label className="admin-field-label" htmlFor="staff-phone">Phone Number</label>
                  <input id="staff-phone" className="admin-form-input" placeholder="+254 7XX XXX XXX" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                </div>
              )}
              <div className="admin-form-group">
                <label className="admin-field-label" htmlFor="staff-role">Team Role</label>
                <select id="staff-role" className="admin-form-select" value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="staff">Staff</option>
                  <option value="rider">Rider</option>
                </select>
              </div>
              <div className="admin-staff-password-note">
                <span className="admin-staff-password-note__label">Temporary sign-in password</span>
                <strong>staff@chateau254</strong>
                <span>Ask the team member to change it after their first sign-in.</span>
              </div>
            </div>

            <div className="admin-modal-actions">
              <button type="button" className="admin-modal-cancel" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
              <button type="submit" className="admin-primary admin-modal-submit" disabled={busy}>
                {busy ? 'Adding staff…' : <><FiPlus /> Add Staff Member</>}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
