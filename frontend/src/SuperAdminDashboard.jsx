
import React, { useEffect, useState } from 'react';
import './SuperAdminDashboard.css';
import {
  LayoutDashboard,
  Users,
  Building2,
  ShieldCheck,
  Settings,
  LogOut,
  UserCog
} from 'lucide-react';

function SuperAdminDashboard({ user, accessToken, onLogout }) {
  const API_BASE_URL = 'http://127.0.0.1:8000';
  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [companyName, setCompanyName] = useState('');
const [companyIndustry, setCompanyIndustry] = useState('');
const [companyWebsite, setCompanyWebsite] = useState('');
const [companyLocation, setCompanyLocation] = useState('');
const [companyMessage, setCompanyMessage] = useState('');
const [companyError, setCompanyError] = useState('');
const [creatingCompany, setCreatingCompany] = useState(false);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Create Staff Form States
const [staffName, setStaffName] = useState('');
const [staffEmail, setStaffEmail] = useState('');
const [staffPassword, setStaffPassword] = useState('');
const [staffRole, setStaffRole] = useState('hr');

const [creatingStaff, setCreatingStaff] = useState(false);
const [staffMessage, setStaffMessage] = useState('');
const [staffError, setStaffError] = useState('');
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [userSearch, setUserSearch] = useState('');

const filteredUsers = users.filter((item) =>
  `${item.full_name} ${item.email} ${item.role}`
    .toLowerCase()
    .includes(userSearch.toLowerCase())
);
  useEffect(() => {
  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      const headers = {
        Authorization: `Bearer ${accessToken}`
      };

      const [usersResponse, companiesResponse, adminsResponse] =
        await Promise.all([
          fetch(`${API_BASE_URL}/admin/users`, { headers }),
          fetch(`${API_BASE_URL}/admin/companies`, { headers }),
          fetch(`${API_BASE_URL}/admin/admins`, { headers })
        ]);

      if (!usersResponse.ok || !companiesResponse.ok || !adminsResponse.ok) {
        throw new Error('Dashboard data load failed. Please login again.');
      }

      const [usersData, companiesData, adminsData] = await Promise.all([
        usersResponse.json(),
        companiesResponse.json(),
        adminsResponse.json()
      ]);

      setUsers(usersData);
      setCompanies(companiesData);
      setAdmins(adminsData);

    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  if (accessToken) {
    loadDashboardData();
  } else {
    setError('Login token not found. Please login again.');
    setLoading(false);
  }
}, [accessToken]);

const handleStatusChange = async (item) => {
  const newStatus = !item.is_active;

  setUpdatingUserId(item.id);
  setActionError('');

  try {
    const response = await fetch(
      `${API_BASE_URL}/admin/users/${item.id}/status?is_active=${newStatus}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Unable to update user status.');
    }

    setUsers((previousUsers) =>
      previousUsers.map((u) =>
        u.id === item.id
          ? { ...u, is_active: data.is_active }
          : u
      )
    );

  } catch (err) {
    setActionError(err.message || 'Something went wrong.');
  } finally {
    setUpdatingUserId(null);
  }
};

const handleCreateStaff = async (e) => {
  e.preventDefault();

  setCreatingStaff(true);
  setStaffMessage('');
  setStaffError('');

  try {
    const response = await fetch(
      `${API_BASE_URL}/admin/create-staff`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`
        },
          body: JSON.stringify({
          full_name: staffName.trim(),
          email: staffEmail.trim(),
          password: staffPassword,
          role: staffRole
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.detail || 'Unable to create staff account.'
      );
    }

    setStaffMessage('Staff account created successfully.');

    setStaffName('');
    setStaffEmail('');
    setStaffPassword('');
    setStaffRole('hr');

    // Refresh dashboard data
    const headers = {
      Authorization: `Bearer ${accessToken}`
    };

    const [usersRes, adminsRes] = await Promise.all([
      fetch(`${API_BASE_URL}/admin/users`, { headers }),
      fetch(`${API_BASE_URL}/admin/admins`, { headers })
    ]);

    if (!usersRes.ok || !adminsRes.ok) {
      throw new Error('Account created, but dashboard refresh failed.');
    }

    const [usersData, adminsData] = await Promise.all([
      usersRes.json(),
      adminsRes.json()
    ]);

    setUsers(usersData);
    setAdmins(adminsData);

  } catch (err) {
    setStaffError(err.message || 'Something went wrong.');
  } finally {
    setCreatingStaff(false);
  }
};
const handleCreateCompany = async (e) => {
  e.preventDefault();

  setCompanyMessage('');
  setCompanyError('');
  setCreatingCompany(true);

  try {
    const response = await fetch(
      'http://127.0.0.1:8000/admin/companies',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          company_name: companyName,
          industry: companyIndustry,
          website: companyWebsite,
          location: companyLocation,
          description: ''
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Company creation failed');
    }

    setCompanyMessage('Company created successfully!');
    setCompanyName('');
    setCompanyIndustry('');
    setCompanyWebsite('');
    setCompanyLocation('');

    const updatedResponse = await fetch(
      'http://127.0.0.1:8000/admin/companies',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    if (updatedResponse.ok) {
      setCompanies(await updatedResponse.json());
    }

  } catch (error) {
    setCompanyError(error.message);
  } finally {
    setCreatingCompany(false);
  }
};

  return (
    <div className="superadmin-layout">

      {/* SIDEBAR */}
      <aside className="superadmin-sidebar">

        <h2 className="superadmin-logo">
          ResumeRank<span>AI</span>
        </h2>

        <p className="superadmin-label">SUPER ADMIN PANEL</p>

        <nav>
          <a href="#overview" className="superadmin-nav active">
            <LayoutDashboard size={19} />
            Dashboard
          </a>

          <a href="#users" className="superadmin-nav">
            <Users size={19} />
            Manage Users
          </a>

          <a href="#companies" className="superadmin-nav">
            <Building2 size={19} />
            Companies
          </a>

          <a href="#admins" className="superadmin-nav">
            <UserCog size={19} />
            Admin Management
          </a>

          <a href="#settings" className="superadmin-nav">
            <Settings size={19} />
            Settings
          </a>
        </nav>

        <button className="superadmin-logout" onClick={onLogout}>
          <LogOut size={19} />
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}
      <main className="superadmin-main" id="overview">
        {loading && (
  <p className="dashboard-message">
    Loading dashboard data...
  </p>
)}

{error && (
  <p className="dashboard-error">
    {error}
  </p>
)}

        <header className="superadmin-header">
          <div>
            <h1>Super Admin Dashboard</h1>
            <p>Manage your ResumeRankAI platform.</p>
          </div>

          <div className="superadmin-profile">
            <ShieldCheck size={22} />
            <div>
              <strong>{user?.full_name || 'Super Admin'}</strong>
              <span>Super Administrator</span>
            </div>
          </div>
        </header>

        <section className="superadmin-welcome">

          <h2>Welcome back, {user?.full_name || 'Super Admin'}!</h2>
          <p>
            You have access to the platform administration panel.
          </p>
        </section>

        <section className="superadmin-cards">

          <div className="superadmin-card">
            <Users size={25} />
            <h3>Manage Users</h3>
          <h2>{loading ? '...' : users.length}</h2>
            <p>Total registered users</p>
              </div>

          <div className="superadmin-card">
            <Building2 size={25} />
            <h3>Companies</h3>
            <h2>{loading ? '...' : companies.length}</h2>
             <p>Total registered companies</p>
          </div>

          <div className="superadmin-card">
            <UserCog size={25} />
            <h3>Administrators</h3>
            <h2>{loading ? '...' : admins.length}</h2>
            <p>Total Admin and HR accounts</p>
          </div>

        </section>

<section className="create-staff-section" id="staff">
  <div className="create-staff-header">
    <div>
      <h2>Create HR / Admin Account</h2>
      <p>Add a new staff member to ResumeRankAI.</p>
    </div>
  </div>

  <form onSubmit={handleCreateStaff} className="staff-form">

    <div className="staff-form-group">
      <label>Full Name</label>
      <input
        type="text"
        placeholder="Enter full name"
        value={staffName}
        onChange={(e) => setStaffName(e.target.value)}
        required
        minLength={2}
      />
    </div>

    <div className="staff-form-group">
      <label>Email Address</label>
      <input
        type="email"
        placeholder="Enter email address"
        value={staffEmail}
        onChange={(e) => setStaffEmail(e.target.value)}
        required
      />
    </div>

    <div className="staff-form-group">
      <label>Password</label>
      <input
        type="password"
        placeholder="Minimum 12 characters"
        value={staffPassword}
        onChange={(e) => setStaffPassword(e.target.value)}
        required
        minLength={12}
        maxLength={128}
      />
    </div>

    <div className="staff-form-group">
      <label>Select Role</label>
      <select
        value={staffRole}
        onChange={(e) => setStaffRole(e.target.value)}
      >
        <option value="hr">HR</option>
        <option value="admin">Admin</option>
      </select>
    </div>

    {staffMessage && (
      <p className="staff-success">{staffMessage}</p>
    )}

    {staffError && (
      <p className="staff-error">{staffError}</p>
    )}

    <button
      type="submit"
      className="create-staff-btn"
      disabled={creatingStaff}
    >
      {creatingStaff ? 'Creating Account...' : 'Create Account'}
    </button>

  </form>
</section>

<section className="manage-users-section" id="users">
  <div className="manage-users-header">
    <div>
      <h2>Manage Users</h2>
      <p>View and manage all registered platform users.</p>
    </div>

    <span className="users-count">
      {filteredUsers.length} Users
    </span>
  </div>
{actionError && (
  <p className="dashboard-error">{actionError}</p>
)}
  <input
    type="text"
    className="user-search-input"
    placeholder="Search by name, email or role..."
    value={userSearch}
    onChange={(e) => setUserSearch(e.target.value)}
  />

  <div className="users-table-wrapper">
    <table className="users-table">
      <thead>
  <tr>
    <th>ID</th>
    <th>Name</th>
    <th>Email</th>
    <th>Role</th>
    <th>Status</th>
    <th>Action</th>
  </tr>
</thead>

      <tbody>
        {filteredUsers.map((item) => (
          <tr key={item.id}>
            <td>{item.id}</td>
            <td>{item.full_name}</td>
            <td>{item.email}</td>
            <td>{item.role}</td>
            <td>
              <span className={`status-badge ${
                item.is_active ? 'active' : 'inactive'
              }`}>
                {item.is_active ? 'Active' : 'Inactive'}
              </span>
            </td>

<td>
  {item.id === user?.id ? (
    <span>Current Account</span>
  ) : (
    <button
      className={`user-action-btn ${
        item.is_active ? 'deactivate-btn' : 'activate-btn'
      }`}
      onClick={() => handleStatusChange(item)}
      disabled={updatingUserId === item.id}
    >
      {updatingUserId === item.id
        ? 'Updating...'
        : item.is_active
          ? 'Deactivate'
          : 'Activate'}
    </button>
  )}
</td>

          </tr>
        ))}

        {filteredUsers.length === 0 && (
          <tr>
            <td colSpan="6">No users found.</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
</section>
        <section className="manage-companies-section" id="companies">

  <div className="manage-companies-header">
    <div>
      <h2>Company Management</h2>
      <p>Create and manage registered companies.</p>
    </div>

    <span>{companies.length} Companies</span>
  </div>

  <form onSubmit={handleCreateCompany} className="company-form">

    <div className="company-form-group">
      <label>Company Name</label>
      <input
        type="text"
        placeholder="Enter company name"
        value={companyName}
        onChange={(e) => setCompanyName(e.target.value)}
        required
        minLength={2}
      />
    </div>

    <div className="company-form-group">
      <label>Industry</label>
      <input
        type="text"
        placeholder="Information Technology"
        value={companyIndustry}
        onChange={(e) => setCompanyIndustry(e.target.value)}
        required
        minLength={2}
      />
    </div>

    <div className="company-form-group">
      <label>Website</label>
      <input
        type="url"
        placeholder="https://example.com"
        value={companyWebsite}
        onChange={(e) => setCompanyWebsite(e.target.value)}
      />
    </div>

    <div className="company-form-group">
      <label>Location</label>
      <input
        type="text"
        placeholder="City, State"
        value={companyLocation}
        onChange={(e) => setCompanyLocation(e.target.value)}
      />
    </div>

    {companyMessage && (
      <p className="company-success">{companyMessage}</p>
    )}

    {companyError && (
      <p className="company-error">{companyError}</p>
    )}

    <button
      type="submit"
      className="create-company-btn"
      disabled={creatingCompany}
    >
      {creatingCompany ? 'Creating Company...' : 'Create Company'}
    </button>

  </form>

  <div className="company-list">
    <h3>Registered Companies</h3>

    {companies.length === 0 ? (
      <p>No companies found.</p>
    ) : (
      companies.map((company) => (
        <div className="company-list-item" key={company.id}>
          <h4>{company.company_name}</h4>
          <p>{company.industry}</p>
          <p>{company.website || 'Website not provided'}</p>
          <p>{company.location || 'Location not provided'}</p>
        </div>
      ))
    )}
  </div>

</section>

        <section className="superadmin-account">
          <h2>Account Information</h2>
          <p><strong>Name:</strong> {user?.full_name}</p>
          <p><strong>Email:</strong> {user?.email}</p>
          <p><strong>Role:</strong> {user?.role}</p>
          <p>
  <strong>Status:</strong>
  <span className={`status-badge ${user?.is_active ? 'active' : 'inactive'}`}>
    {user?.is_active ? 'Active' : 'Inactive'}
  </span>
</p>
        </section>

      </main>
    </div>
  );
}

export default SuperAdminDashboard;
