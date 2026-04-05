import { useState, useEffect, useCallback } from 'react';
import { adminService, docTypeService } from '../services';
import { useToast } from '../components/Toast';
import CustomSelect from '../components/CustomSelect';
import { Users, FolderTree, Plus, Edit2, Trash2, X, Search, User as UserIcon, Loader2 } from 'lucide-react';

export default function AdminDashboard() {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState('users');
  const [docTypes, setDocTypes] = useState([]);
  const [loadingDocTypes, setLoadingDocTypes] = useState(false);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'user' });
  const [creatingUser, setCreatingUser] = useState(false);

  const [docTypeForm, setDocTypeForm] = useState({ name: '', inputPath: '', outputPath: '', suffix: '_signed' });
  const [editingId, setEditingId] = useState(null);
  const [showDocTypeForm, setShowDocTypeForm] = useState(false);
  const [savingDocType, setSavingDocType] = useState(false);

  const fetchDocTypes = useCallback(async () => {
    setLoadingDocTypes(true);
    try {
      const res = await docTypeService.getAll();
      setDocTypes(res.data);
    } catch {
      addToast('Failed to load document types', 'error');
    } finally {
      setLoadingDocTypes(false);
    }
  }, [addToast]);

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const res = await adminService.getUsers();
      setUsers(res.data);
    } catch {
      addToast('Failed to load users', 'error');
    } finally {
      setLoadingUsers(false);
    }
  }, [addToast]);

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    } else if (activeTab === 'doctypes') {
      fetchDocTypes();
    }
  }, [activeTab, fetchDocTypes, fetchUsers]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!userForm.name || !userForm.email || !userForm.password) {
      addToast('Please fill in all fields', 'warning');
      return;
    }
    if (userForm.password.length < 6) {
      addToast('Password must be at least 6 characters', 'warning');
      return;
    }

    setCreatingUser(true);
    try {
      await adminService.createUser(userForm);
      addToast('User created successfully', 'success');
      setUserForm({ name: '', email: '', password: '', role: 'user' });
      fetchUsers();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create user', 'error');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleSaveDocType = async (e) => {
    e.preventDefault();
    if (!docTypeForm.name || !docTypeForm.inputPath || !docTypeForm.outputPath) {
      addToast('Please fill in all required fields', 'warning');
      return;
    }

    setSavingDocType(true);
    try {
      if (editingId) {
        await adminService.updateDocType(editingId, docTypeForm);
        addToast('Document type updated', 'success');
      } else {
        await adminService.createDocType(docTypeForm);
        addToast('Document type created', 'success');
      }
      resetDocTypeForm();
      fetchDocTypes();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save document type', 'error');
    } finally {
      setSavingDocType(false);
    }
  };

  const resetDocTypeForm = () => {
    setDocTypeForm({ name: '', inputPath: '', outputPath: '', suffix: '_signed' });
    setEditingId(null);
    setShowDocTypeForm(false);
  };

  const handleEditDocType = (dt) => {
    setDocTypeForm({
      name: dt.NAME,
      inputPath: dt.INPUT_PATH,
      outputPath: dt.OUTPUT_PATH,
      suffix: dt.SUFFIX || '_signed',
    });
    setEditingId(dt.ID);
    setShowDocTypeForm(true);
  };

  const handleDeleteDocType = async (id) => {
    if (!confirm('Are you sure you want to delete this document type?')) return;
    try {
      await adminService.deleteDocType(id);
      addToast('Document type deleted', 'success');
      fetchDocTypes();
    } catch {
      addToast('Failed to delete document type', 'error');
    }
  };

  return (
    <div className="w-full pl-0 pr-4">
      <div className="mb-4">
        <h1 className="text-xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 text-sm">Manage users and document types</p>
      </div>

      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg mb-4 w-fit">
        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'users' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
        >
          <Users className="w-4 h-4" />
          Users
        </button>
        <button
          onClick={() => setActiveTab('doctypes')}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'doctypes' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
        >
          <FolderTree className="w-4 h-4" />
          Document Types
        </button>
      </div>

      {activeTab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full h-[calc(100vh-230px)] overflow-hidden">
          {/* Create User Form - Left Side */}
          <div className="lg:col-span-5 xl:col-span-4">
            <div className="card h-full flex flex-col p-5">
              <h2 className="text-base font-semibold mb-3">Create New User</h2>
              <form onSubmit={handleCreateUser} className="space-y-3.5 flex-1">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={userForm.name}
                    onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                    className="input-field py-2"
                    placeholder="John Doe"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    className="input-field py-2"
                    placeholder="john@example.com"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                  <input
                    type="password"
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    className="input-field py-2"
                    placeholder="min 6 chars"
                    minLength={6}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                  <CustomSelect
                    options={[
                      { value: 'user', label: 'User' },
                      { value: 'admin', label: 'Admin' }
                    ]}
                    value={userForm.role}
                    onChange={(val) => setUserForm({ ...userForm, role: val })}
                  />
                </div>
                <div className="pt-2">
                  <button type="submit" className="btn-primary w-full" disabled={creatingUser}>
                    {creatingUser ? 'Creating...' : (
                      <>
                        <Plus className="w-4 h-4 mr-2" />
                        Create User
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* User List Panel - Right Side */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4 overflow-hidden">
            <div className="card flex flex-col h-full p-0 overflow-hidden">
              <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search users by name or email..."
                    className="input-field pl-10 py-2 bg-white"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                {loadingUsers ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
                    <p className="text-gray-500 mt-3 text-sm">Loading users...</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {users.filter(u =>
                      u.NAME.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      u.EMAIL.toLowerCase().includes(searchQuery.toLowerCase())
                    ).map((user) => (
                      <div key={user.ID} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg hover:border-brand-200 hover:bg-brand-50/10 transition-colors group">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-full ${user.ROLE === 'admin' ? 'bg-purple-50 text-purple-600' : 'bg-brand-50 text-brand-600'}`}>
                            <UserIcon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-900 leading-tight">{user.NAME}</p>
                            <p className="text-xs text-gray-500">{user.EMAIL}</p>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${user.ROLE === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'
                          }`}>
                          {user.ROLE}
                        </span>
                      </div>
                    ))}
                    {users.length > 0 && users.filter(u =>
                      u.NAME.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      u.EMAIL.toLowerCase().includes(searchQuery.toLowerCase())
                    ).length === 0 && (
                        <div className="text-center py-12 text-gray-500">
                          <p className="text-sm">No users found matching "{searchQuery}"</p>
                        </div>
                      )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'doctypes' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Document Types</h2>
            <button
              onClick={() => {
                setDocTypeForm({ name: '', inputPath: '', outputPath: '', suffix: '_signed' });
                setEditingId(null);
                setShowDocTypeForm(true);
              }}
              className="btn-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Document Type
            </button>
          </div>

          {showDocTypeForm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40 p-4">
              <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">
                    {editingId ? 'Edit Document Type' : 'New Document Type'}
                  </h3>
                  <button onClick={resetDocTypeForm} className="text-gray-400 hover:text-gray-600">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <form onSubmit={handleSaveDocType} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Name *</label>
                    <input
                      type="text"
                      value={docTypeForm.name}
                      onChange={(e) => setDocTypeForm({ ...docTypeForm, name: e.target.value })}
                      className="input-field"
                      placeholder="e.g., Invoices"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Input Path *</label>
                    <input
                      type="text"
                      value={docTypeForm.inputPath}
                      onChange={(e) => setDocTypeForm({ ...docTypeForm, inputPath: e.target.value })}
                      className="input-field"
                      placeholder="/path/to/input/folder"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Output Path *</label>
                    <input
                      type="text"
                      value={docTypeForm.outputPath}
                      onChange={(e) => setDocTypeForm({ ...docTypeForm, outputPath: e.target.value })}
                      className="input-field"
                      placeholder="/path/to/output/folder"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Suffix</label>
                    <input
                      type="text"
                      value={docTypeForm.suffix}
                      onChange={(e) => setDocTypeForm({ ...docTypeForm, suffix: e.target.value })}
                      className="input-field"
                      placeholder="_signed"
                    />
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button type="submit" className="btn-primary" disabled={savingDocType}>
                      {savingDocType ? 'Saving...' : (editingId ? 'Update' : 'Create')}
                    </button>
                    <button type="button" onClick={resetDocTypeForm} className="btn-secondary">
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {loadingDocTypes ? (
            <div className="card text-center py-12">
              <svg className="animate-spin h-8 w-8 text-brand-600 mx-auto" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <p className="text-gray-500 mt-3">Loading document types...</p>
            </div>
          ) : docTypes.length === 0 ? (
            <div className="card text-center py-12">
              <FolderTree className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No document types configured</p>
              <p className="text-gray-400 text-sm mt-1">Create one to get started</p>
            </div>
          ) : (
            <div className="card overflow-hidden p-0">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">Input Path</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">Output Path</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Suffix</th>
                    <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {docTypes.map((dt) => (
                    <tr key={dt.ID} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium text-gray-900">{dt.NAME}</td>
                      <td className="px-6 py-4 text-sm text-gray-500 font-mono hidden md:table-cell">{dt.INPUT_PATH}</td>
                      <td className="px-6 py-4 text-sm text-gray-500 font-mono hidden md:table-cell">{dt.OUTPUT_PATH}</td>
                      <td className="px-6 py-4 text-sm text-gray-500">{dt.SUFFIX}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEditDocType(dt)}
                            className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteDocType(dt.ID)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
