import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { api } from '../api/client';

// "Alerts" nav link with the number of unread alerts. Refreshes every 30 seconds.
export default function AlertBell() {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      api
        .alertCount()
        .then((r) => !cancelled && setUnread(r.unread))
        .catch(() => {});
    load();
    const timer = setInterval(load, 30000);
    const onUpdate = (e) => setUnread(e.detail);
    window.addEventListener('sweety:alerts', onUpdate);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('sweety:alerts', onUpdate);
    };
  }, []);

  return (
    <NavLink to="/alerts" aria-label={unread ? `Alerts, ${unread} unread` : 'Alerts'}>
      Alerts
      {unread > 0 && <span className="nav-count">{unread > 99 ? '99+' : unread}</span>}
    </NavLink>
  );
}
