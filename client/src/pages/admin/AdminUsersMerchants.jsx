import { useEffect, useState } from 'react';
import { Check, X, Ban, ShieldCheck } from 'lucide-react';
import { adminAPI } from '../../services/api';
import { useToast } from '../../hooks/useToast';
import StatusBadge from '../../components/common/StatusBadge';
import { TableSkeleton } from '../../components/common/LoadingSkeleton';
import Modal from '../../components/common/Modal';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function AdminCustomers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getUsers({ role: 'customer', ...(search ? { search } : {}) });
      setUsers(res.data.data.users || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [search]);

  const handleToggle = async (id) => {
    try {
      await adminAPI.toggleUserStatus(id);
      toast.success('Customer account status updated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-sky-text">Customer Management</h1>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, phone..."
          className="sky-input w-64 text-xs"
        />
      </div>

      {loading ? (
        <TableSkeleton />
      ) : (
        <div className="sky-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sky-border text-xs uppercase text-sky-muted bg-sky-surface/60">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-border/60">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-sky-text">{u.name}</p>
                    <p className="text-xs text-sky-muted">{u.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-sky-muted">{u.phone}</td>
                  <td className="px-4 py-3 text-xs text-sky-muted">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.isActive ? 'active' : 'suspended'} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggle(u._id)}
                      className="sky-btn-ghost py-1.5 px-3 text-xs"
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminMerchants({ pendingOnly = false }) {
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [commissionDrafts, setCommissionDrafts] = useState({});
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getMerchants(pendingOnly ? { status: 'pending' } : {});
      const list = res.data.data.merchants || [];
      setMerchants(list);
      setCommissionDrafts(
        Object.fromEntries(list.map((m) => [m._id, m.commissionRate ?? '']))
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [pendingOnly]);

  const handleApprove = async (id) => {
    await adminAPI.approveMerchant(id);
    toast.success('Merchant approved');
    load();
  };

  const handleReject = async (e) => {
    e.preventDefault();
    await adminAPI.rejectMerchant(rejectModal._id, rejectReason);
    toast.info('Merchant rejected');
    setRejectModal(null);
    setRejectReason('');
    load();
  };

  const handleSuspend = async (id) => {
    await adminAPI.suspendMerchant(id);
    toast.info('Merchant status toggled');
    load();
  };

  const handleCommission = async (id) => {
    const val = commissionDrafts[id];
    await adminAPI.updateMerchantCommission(id, val === '' ? null : Number(val));
    toast.success('Merchant commission updated');
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-sky-text">
          {pendingOnly ? 'Merchant Approval Queue' : 'Merchant Management'}
        </h1>
        <p className="text-xs text-sky-muted mt-0.5">
          Approve, reject, suspend storefronts, or configure custom commission rates
        </p>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : merchants.length === 0 ? (
        <div className="sky-card p-8 text-center text-sm text-sky-muted">
          {pendingOnly ? 'No pending merchant applications.' : 'No merchants found.'}
        </div>
      ) : (
        <div className="sky-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sky-border text-xs uppercase text-sky-muted bg-sky-surface/60">
              <tr>
                <th className="px-4 py-3">Store & Owner</th>
                <th className="px-4 py-3">GSTIN / City</th>
                <th className="px-4 py-3">Sales</th>
                <th className="px-4 py-3">Commission %</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-border/60">
              {merchants.map((m) => (
                <tr key={m._id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-sky-text">{m.storeName}</p>
                    <p className="text-xs text-sky-muted">
                      {m.userId?.name} · {m.userId?.email}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-sky-muted">
                    <p className="font-mono">{m.gstin || 'No GSTIN'}</p>
                    <p>{m.businessAddress?.city}, {m.businessAddress?.state}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-sky-text">
                    {formatCurrency(m.totalSales)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        max="60"
                        placeholder="Default"
                        value={commissionDrafts[m._id] ?? ''}
                        onChange={(e) =>
                          setCommissionDrafts((p) => ({ ...p, [m._id]: e.target.value }))
                        }
                        className="sky-input w-20 py-1 px-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleCommission(m._id)}
                        className="sky-btn-ghost py-1 px-2 text-[11px]"
                      >
                        Set
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={m.approvalStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {m.approvalStatus === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleApprove(m._id)}
                            className="sky-btn-aqua py-1.5 px-2.5 text-xs"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectModal(m)}
                            className="sky-btn-ghost py-1.5 px-2.5 text-xs text-sky-error"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </>
                      )}
                      {['approved', 'suspended'].includes(m.approvalStatus) && (
                        <button
                          type="button"
                          onClick={() => handleSuspend(m._id)}
                          className="sky-btn-ghost py-1.5 px-2.5 text-xs"
                        >
                          {m.approvalStatus === 'suspended' ? (
                            <>
                              <ShieldCheck className="h-3.5 w-3.5 text-sky-success" />
                              Activate
                            </>
                          ) : (
                            <>
                              <Ban className="h-3.5 w-3.5 text-sky-error" />
                              Suspend
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={Boolean(rejectModal)}
        onClose={() => setRejectModal(null)}
        title={`Reject ${rejectModal?.storeName || ''}`}
      >
        <form onSubmit={handleReject} className="space-y-4">
          <textarea
            rows={3}
            required
            placeholder="Reason for rejecting this merchant application..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="sky-input"
          />
          <button type="submit" className="sky-btn-aqua w-full">
            Confirm Rejection
          </button>
        </form>
      </Modal>
    </div>
  );
}
