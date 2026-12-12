
import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  UserRound,
  FileText,
  BriefcaseBusiness,
  ClipboardList,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  Upload,
  Search,
  CheckCircle,
  Clock,
  XCircle
} from 'lucide-react';

import './CandidateDashboard.css';

function CandidateDashboard({ user, accessToken, onLogout }) {
  const [activePage, setActivePage] = useState('Overview');
  const [profile, setProfile] = useState({
  fullName: user?.full_name || '',
  email: user?.email || '',
  phone: '',
  location: '',
  education: '',
  college: '',
  graduationYear: '',
  skills: '',
  experience: ''
});

const [profileMessage, setProfileMessage] = useState('');
const [applications, setApplications] = useState([]);
const [notifications, setNotifications] = useState([]);
const [notificationsLoading, setNotificationsLoading] = useState(false);
const [notificationsError, setNotificationsError] = useState('');
const [applicationsLoading, setApplicationsLoading] = useState(true);
const [applicationsError, setApplicationsError] = useState('');
const [jobs, setJobs] = useState([]);
const [jobsLoading, setJobsLoading] = useState(false);
const [jobsError, setJobsError] = useState('');
const [resumeFile, setResumeFile] = useState(null);
const [resumeMessage, setResumeMessage] = useState('');
const [resumeLoading, setResumeLoading] = useState(false);
const [uploadedResume, setUploadedResume] = useState(null);

useEffect(() => {
  const fetchApplications = async () => {
    try {
      setApplicationsLoading(true);
      setApplicationsError('');

      const response = await fetch(
        'http://127.0.0.1:8000/applications/my',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || 'Unable to load applications'
        );
      }

      setApplications(Array.isArray(data) ? data : []);

    } catch (error) {
      setApplicationsError(error.message);
    } finally {
      setApplicationsLoading(false);
    }
  };

  fetchApplications();
}, [accessToken]);
useEffect(() => {
  const fetchJobs = async () => {
    try {
      setJobsLoading(true);
      setJobsError('');

      const response = await fetch(
        'http://127.0.0.1:8000/jobs/'
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to load jobs');
      }

      setJobs(Array.isArray(data) ? data : []);

    } catch (error) {
      setJobsError(error.message);
    } finally {
      setJobsLoading(false);
    }
  };

  fetchJobs();
}, []);
const handleApplyJob = async (jobId) => {
  try {
    const response = await fetch(
      `http://127.0.0.1:8000/applications/${jobId}/apply`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Application failed');
    }

    alert('Application submitted successfully!');

    const updatedResponse = await fetch(
      'http://127.0.0.1:8000/applications/my',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    if (updatedResponse.ok) {
      const updatedApplications = await updatedResponse.json();
      setApplications(updatedApplications);
    }

  } catch (error) {
    alert(error.message);
  }
};
const handleResumeUpload = async (e) => {
  e.preventDefault();

  if (!resumeFile) {
    setResumeMessage('Please select your resume first.');
    return;
  }

  const formData = new FormData();
  formData.append('file', resumeFile);

  try {
    setResumeLoading(true);
    setResumeMessage('');

    const response = await fetch(
      'http://127.0.0.1:8000/resume/upload',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`
        },
        body: formData
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Resume upload failed');
    }

    setUploadedResume(data);
setResumeFile(null);

const attachResponse = await fetch(
  'http://127.0.0.1:8000/applications/attach-latest-resume',
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  }
);

const attachData = await attachResponse.json();

if (!attachResponse.ok) {
  throw new Error(
    attachData.detail || 'Resume uploaded, but attachment failed'
  );
}

setResumeMessage(
  `Resume uploaded and attached to ${attachData.applications_updated} application(s).`
);

  } catch (error) {
    setResumeMessage(error.message);
  } finally {
    setResumeLoading(false);
  }
};

const handleProfileChange = (e) => {
  const { name, value } = e.target;

  setProfile((prev) => ({
    ...prev,
    [name]: value
  }));
};


const handleProfileSave = async (e) => {
  e.preventDefault();

  try {
    setProfileMessage('Saving profile...');

    const response = await fetch(
      'http://127.0.0.1:8000/profile/me',
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          phone: profile.phone,
          location: profile.location,
          education: profile.education,
          college: profile.college,
          graduation_year: profile.graduationYear,
          experience_level: profile.experience,
          skills: profile.skills
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Profile update failed');
    }

    setProfileMessage('Profile saved successfully!');

  } catch (error) {
    setProfileMessage(error.message);
  }
};

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menuItems = [
    { name: 'Overview', icon: LayoutDashboard },
    { name: 'My Profile', icon: UserRound },
    { name: 'My Resume', icon: FileText },
    { name: 'Find Jobs', icon: BriefcaseBusiness },
    { name: 'My Applications', icon: ClipboardList },
    { name: 'Notifications', icon: Bell },
    { name: 'Settings', icon: Settings }
  ];

  const getStatusIcon = (status) => {
    if (status === 'Shortlisted') return <CheckCircle size={16} />;
    if (status === 'Rejected') return <XCircle size={16} />;
    return <Clock size={16} />;
  };

  return (
    <div className="candidate-dashboard">

      <aside className={`candidate-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="dashboard-logo">
          ResumeRank<span>AI</span>
          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X />
          </button>
        </div>

        <p className="sidebar-label">MENU</p>

        <nav>
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={activePage === item.name ? 'active' : ''}
                onClick={() => {
                  setActivePage(item.name);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={19} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <button
      className="dashboard-logout"
        onClick={onLogout}
            >
            <LogOut size={19} />
          Logout
        </button>
      </aside>

      <main className="candidate-main">

        <header className="dashboard-header">
          <button
            className="menu-toggle"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu />
          </button>

          <div>
            <h2>{activePage}</h2>
            <p>Welcome to your candidate workspace</p>
          </div>

          <div className="dashboard-user">
            <button className="notification-button">
              <Bell size={20} />
            </button>
            <div className="user-avatar">
            {user?.full_name?.charAt(0)?.toUpperCase() || 'C'}
           </div>

<div className="user-details">
  <strong>{user?.full_name || 'Candidate'}</strong>
  <span>{user?.email || 'Job Seeker'}</span>
</div>
          </div>
        </header>

        {activePage === 'Overview' && (
          <div className="dashboard-content">

            <section className="dashboard-welcome">
              <div>
                <span> CANDIDATE WORKSPACE </span>
                <h1>Welcome Back, {user?.full_name || 'Candidate'}!</h1>
                <p>
                  Track your applications and move closer to your dream job.
                </p>
              </div>

              <div className="welcome-icon">
                <BriefcaseBusiness size={55} />
              </div>
            </section>

            <section className="dashboard-stats">

              <div className="stat-card">
                <div className="stat-icon blue">
                  <ClipboardList />
                </div>
                <p>Total Applications</p>
                <h2>03</h2>
                <span>Applications submitted</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">
                  <CheckCircle />
                </div>
                <p>Shortlisted</p>
                <h2>01</h2>
                <span>Companies interested</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">
                  <Clock />
                </div>
                <p>Under Review</p>
                <h2>01</h2>
                <span>Waiting for response</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon purple">
                  <FileText />
                </div>
                <p>Profile Status</p>
                <h2>70%</h2>
                <span>Complete your profile</span>
              </div>

            </section>

            <section className="dashboard-lower">

              <div className="applications-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Recent Applications</h3>
                    <p>Track your recent job applications</p>
                  </div>

                  <button onClick={() => setActivePage('My Applications')}>
                    View All
                  </button>
                </div>

                <div className="application-list">

{applicationsLoading ? (
  <p>Loading your applications...</p>
) : applicationsError ? (
  <p>{applicationsError}</p>
) : applications.length === 0 ? (
  <p>You have not applied for any jobs yet.</p>
) : (
  applications.map((app) => (
    <div className="application-row" key={app.application_id}>
      <div className="company-avatar">
        {app.company_name?.charAt(0)?.toUpperCase() || 'C'}
      </div>

      <div className="application-info">
        <strong>{app.job_title}</strong>
        <span>{app.company_name}</span>

        <small>
          Applied: {app.applied_at
            ? new Date(app.applied_at).toLocaleDateString('en-IN')
            : 'Date unavailable'}
        </small>

        <small>ATS Score: {app.ats_score ?? 0}%</small>
      </div>

      <div className={`application-status ${app.status.toLowerCase().replaceAll(' ', '-')}`}>
        {getStatusIcon(app.status)}
        {app.status}
      </div>
    </div>
  ))
)}

                </div>
              </div>

              <div className="profile-panel">
                <h3>Complete Your Profile</h3>
                <p>Improve your profile to get noticed by recruiters.</p>

                <div className="profile-progress">
                  <div>
                    <strong>70% Complete</strong>
                    <span>70%</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill"></div>
                  </div>
                </div>

                <ul>
                  <li><CheckCircle size={17} /> Basic Information</li>
                  <li><CheckCircle size={17} /> Email Verified</li>
                  <li><Clock size={17} /> Add Education Details</li>
                  <li><Clock size={17} /> Upload Your Resume</li>
                </ul>

                <button
                  className="complete-profile-btn"
                  onClick={() => setActivePage('My Profile')}
                >
                  Complete Profile
                </button>
              </div>

            </section>

            <section className="quick-actions">
              <h3>Quick Actions</h3>

              <div>
                <button onClick={() => setActivePage('My Resume')}>
                  <Upload size={19} />
                  Upload Resume
                </button>

                <button onClick={() => setActivePage('Find Jobs')}>
                  <Search size={19} />
                  Explore Jobs
                </button>

                <button onClick={() => setActivePage('My Profile')}>
                  <UserRound size={19} />
                  Edit Profile
                </button>
              </div>
            </section>

          </div>
        )}
{activePage === 'Find Jobs' && (
  <div className="dashboard-content">
    <div className="profile-form-container">
      <div className="profile-form-heading">
        <h2>Explore Available Jobs</h2>
        <p>Find the right opportunity and apply for your dream job.</p>
      </div>

      {jobsLoading ? (
        <p>Loading available jobs...</p>
      ) : jobsError ? (
        <p>{jobsError}</p>
      ) : jobs.length === 0 ? (
        <p>No active jobs available right now.</p>
      ) : (
        <div className="posted-jobs-list">
          {jobs.map((job) => (
            <div className="posted-job-card" key={job.id}>
              <h3>{job.title}</h3>

              <p>{job.description}</p>

              <div className="job-details">
                <span>Skills: {job.required_skills}</span>
                <span>Experience: {job.experience_required}</span>
                <span>Type: {job.job_type}</span>
                <span>Company: {job.company_name}</span>
              </div>

              <button
                type="button"
                onClick={() => handleApplyJob(job.id)}
              >
                Apply Now
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
)}

{activePage === 'My Profile' ? (
  <div className="profile-form-container">
    <div className="profile-form-heading">
      <h2>Personal Information</h2>
      <p>Complete your profile to help recruiters understand you better.</p>
    </div>

    <form onSubmit={handleProfileSave}>
      <div className="profile-form-grid">

        <div className="profile-field">
          <label>Full Name</label>
          <input name="fullName" value={profile.fullName}
            onChange={handleProfileChange} required />
        </div>

        <div className="profile-field">
          <label>Email Address</label>
          <input type="email" name="email" value={profile.email}
            onChange={handleProfileChange} required />
        </div>

        <div className="profile-field">
          <label>Mobile Number</label>
          <input name="phone" value={profile.phone}
            onChange={handleProfileChange} placeholder="Enter mobile number" />
        </div>

        <div className="profile-field">
          <label>Location</label>
          <input name="location" value={profile.location}
            onChange={handleProfileChange} placeholder="City, State" />
        </div>

        <div className="profile-field">
          <label>Highest Education</label>
          <input name="education" value={profile.education}
            onChange={handleProfileChange} placeholder="e.g. B.Tech" />
        </div>

        <div className="profile-field">
          <label>College / University</label>
          <input name="college" value={profile.college}
            onChange={handleProfileChange} placeholder="Enter college name" />
        </div>

        <div className="profile-field">
          <label>Graduation Year</label>
          <input name="graduationYear" value={profile.graduationYear}
            onChange={handleProfileChange} placeholder="e.g. 2026" />
        </div>

        <div className="profile-field">
          <label>Work Experience</label>
          <input name="experience" value={profile.experience}
            onChange={handleProfileChange} placeholder="e.g. Fresher" />
        </div>

        <div className="profile-field full-width">
          <label>Skills</label>
          <textarea name="skills" value={profile.skills}
            onChange={handleProfileChange}
            placeholder="Python, React, HTML, CSS..." />
        </div>

      </div>

      <button type="submit" className="complete-profile-btn">
        Save Profile
      </button>

      {profileMessage && <p>{profileMessage}</p>}
    </form>
  </div>
) :
activePage === 'My Applications' ? (
  <div className="dashboard-content">
    <div className="profile-form-container">
      <div className="profile-form-heading">
        <h2>My Applications</h2>
        <p>Track all your submitted job applications.</p>
      </div>

      {applicationsLoading ? (
        <p>Loading applications...</p>
      ) : applicationsError ? (
        <p>{applicationsError}</p>
      ) : applications.length === 0 ? (
        <p>You have not applied for any jobs yet.</p>
      ) : (
        <div className="application-list">
          {applications.map((app) => (
            <div className="application-row" key={app.application_id}>
              <div className="company-avatar">
                {app.company_name?.charAt(0)?.toUpperCase() || 'C'}
              </div>

              <div className="application-info">
                <strong>{app.job_title}</strong>
                <span>{app.company_name}</span>
                <small>
                  Applied: {app.applied_at
                    ? new Date(app.applied_at).toLocaleDateString('en-IN')
                    : 'Date unavailable'}
                </small>
                <small>ATS Score: {app.ats_score ?? 0}%</small>
              </div>

              <div className={`application-status ${app.status.toLowerCase().replaceAll(' ', '-')}`}>
                {getStatusIcon(app.status)}
                {app.status}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
) :
activePage === 'My Resume' ? (
  <div className="profile-form-container">
    <div className="profile-form-heading">
      <h2>Upload Your Resume</h2>
      <p>Upload your latest resume in PDF or DOCX format.</p>
    </div>

    <form onSubmit={handleResumeUpload}>
      <div className="profile-field">
        <label>Select Resume</label>
        <input
          type="file"
          accept=".pdf,.docx"
          onChange={(e) => {
            setResumeFile(e.target.files[0] || null);
            setResumeMessage('');
          }}
        />
      </div>

      {resumeFile && (
        <p>Selected File: {resumeFile.name}</p>
      )}

      <button
        type="submit"
        className="complete-profile-btn"
        disabled={resumeLoading}
      >
        {resumeLoading ? 'Uploading...' : 'Upload Resume'}
      </button>

      {resumeMessage && <p>{resumeMessage}</p>}

      {uploadedResume && (
        <div>
          <h3>Uploaded Resume</h3>
          <p>{uploadedResume.file_name}</p>
          <p>Resume ID: {uploadedResume.resume_id}</p>
        </div>
      )}
    </form>
  </div>
) :
    activePage !== 'Overview' && activePage !== 'Find Jobs' ? (
  <div className="dashboard-placeholder">
    <div><BriefcaseBusiness size={35} /></div>
    <h2>{activePage}</h2>
    <p>This section will be developed in the next step.</p>
    <button onClick={() => setActivePage('Overview')}>
      Back to Overview
    </button>
  </div>
) : null}


      </main>
    </div>
  );
}

export default CandidateDashboard;
