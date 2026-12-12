
import React, { useEffect, useState } from 'react';
import './HRDashboard.css';

import {
  LayoutDashboard,
  Users,
  BriefcaseBusiness,
  CalendarDays,
  UserCircle,
  LogOut,
  Menu,
  X,
  FileText,
  Clock
} from 'lucide-react';

const API_BASE_URL = 'http://127.0.0.1:8000';

function HRDashboard({ user, accessToken, onLogout }) {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
const [interviewMessage, setInterviewMessage] = useState('');
const [interviewLoading, setInterviewLoading] = useState(false);
const [selectedApplication, setSelectedApplication] = useState('');
const [scheduledAt, setScheduledAt] = useState('');
const [interviewType, setInterviewType] = useState('Online');
const [meetingLink, setMeetingLink] = useState('');
const [interviewNotes, setInterviewNotes] = useState('');
  const [jobs, setJobs] = useState([]);
  const [jobTitle, setJobTitle] = useState('');
const [jobDescription, setJobDescription] = useState('');
const [requiredSkills, setRequiredSkills] = useState('');
const [experienceRequired, setExperienceRequired] = useState('');
const [jobType, setJobType] = useState('Full-time');
const [jobMessage, setJobMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadHRData = async () => {
      setLoading(true);
      setError('');

      try {
        const headers = {
          Authorization: `Bearer ${accessToken}`
        };

        const [applicationsResponse, jobsResponse, interviewsResponse] =
  await Promise.all([
    fetch(`${API_BASE_URL}/applications/all`, { headers }),
    fetch(`${API_BASE_URL}/jobs/`, { headers }),
    fetch(`${API_BASE_URL}/interviews/all`, { headers })
  ]);

        const applicationsData = await applicationsResponse.json();
        const jobsData = await jobsResponse.json();
        const interviewsData = await interviewsResponse.json();

        if (!applicationsResponse.ok) {
          throw new Error(
            applicationsData.detail || 'Unable to load applications.'
          );
        }

        if (!jobsResponse.ok) {
          throw new Error(
            jobsData.detail || 'Unable to load jobs.'
          );
        }

        setApplications(
          Array.isArray(applicationsData)
            ? applicationsData
            : applicationsData.items || []
        );

        setJobs(
          Array.isArray(jobsData)
            ? jobsData
            : jobsData.items || []
        );
        if (!interviewsResponse.ok) {
  throw new Error(
    interviewsData.detail || 'Unable to load interviews.'
  );
}

setInterviews(
  Array.isArray(interviewsData) ? interviewsData : []
);

      } catch (err) {
        setError(err.message || 'Unable to load HR dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    if (accessToken) {
      loadHRData();
    }
  }, [accessToken]);
  const handleDownloadResume = async (resumeId, fileName) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/resume/${resumeId}/download`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.detail || 'Resume download failed');
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = fileName || 'candidate_resume';
    document.body.appendChild(link);
    link.click();

    link.remove();
    window.URL.revokeObjectURL(url);

  } catch (error) {
    alert(error.message);
  }
};

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'applications', label: 'Applications', icon: Users },
    { id: 'jobs', label: 'Manage Jobs', icon: BriefcaseBusiness },
    { id: 'interviews', label: 'Interviews', icon: CalendarDays },
    { id: 'profile', label: 'My Profile', icon: UserCircle }
  ];
  const handleCreateJob = async (e) => {
  e.preventDefault();
  setJobMessage('');

  try {
    const params = new URLSearchParams({
      title: jobTitle,
      description: jobDescription,
      required_skills: requiredSkills,
      experience_required: experienceRequired,
      job_type: jobType
    });

    const response = await fetch(
      `${API_BASE_URL}/jobs/create?${params.toString()}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Job creation failed');
    }

    setJobMessage('Job posted successfully!');

    setJobTitle('');
    setJobDescription('');
    setRequiredSkills('');
    setExperienceRequired('');
    setJobType('Full-time');

    const jobsResponse = await fetch(`${API_BASE_URL}/jobs/`);

    if (jobsResponse.ok) {
      const updatedJobs = await jobsResponse.json();
      setJobs(updatedJobs);
    }

  } catch (error) {
    setJobMessage(error.message);
  }
};

const handleStatusChange = async (applicationId, newStatus) => {
  try {
    const params = new URLSearchParams({
      status: newStatus
    });

    const response = await fetch(
      `${API_BASE_URL}/applications/${applicationId}/status?${params.toString()}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Status update failed');
    }

    setApplications((previousApplications) =>
      previousApplications.map((item) =>
        item.application_id === applicationId
          ? { ...item, status: newStatus }
          : item
      )
    );

    alert('Application status updated successfully!');

  } catch (error) {
    alert(error.message);
  }
};

const handleScheduleInterview = async (e) => {
  e.preventDefault();
  setInterviewMessage('');

  if (!selectedApplication || !scheduledAt) {
    setInterviewMessage('Please select a candidate and interview date/time.');
    return;
  }

  setInterviewLoading(true);

  try {
    const params = new URLSearchParams({
      application_id: selectedApplication,
      scheduled_at: scheduledAt,
      interview_type: interviewType,
      meeting_link: meetingLink,
      notes: interviewNotes
    });

    const response = await fetch(
      `${API_BASE_URL}/interviews/create?${params.toString()}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Interview scheduling failed.');
    }

    setInterviewMessage('Interview scheduled successfully!');
    setSelectedApplication('');
    setScheduledAt('');
    setInterviewType('Online');
    setMeetingLink('');
    setInterviewNotes('');

    const updatedResponse = await fetch(
      `${API_BASE_URL}/interviews/all`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    if (!updatedResponse.ok) {
      throw new Error('Interview created, but list refresh failed.');
    }

    const updatedInterviews = await updatedResponse.json();
    setInterviews(updatedInterviews);

  } catch (error) {
    setInterviewMessage(error.message);
  } finally {
    setInterviewLoading(false);
  }
};


  return (
    <div className="hr-dashboard">

      <aside className={`hr-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="hr-brand">
          <h2>ResumeRank<span>AI</span></h2>
          <button
            className="hr-close-menu"
            onClick={() => setSidebarOpen(false)}
          >
            <X />
          </button>
        </div>

        <div className="hr-sidebar-label">WORKSPACE</div>

        <nav className="hr-navigation">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={
                  activeSection === item.id ? 'active' : ''
                }
                onClick={() => {
                  setActiveSection(item.id);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button className="hr-logout" onClick={onLogout}>
          <LogOut size={19} />
          Logout
        </button>
      </aside>

      <main className="hr-main">

        <header className="hr-topbar">
          <button
            className="hr-menu-toggle"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu />
          </button>

          <div>
            <h2>HR Workspace</h2>
            <p>Manage your recruitment activities</p>
          </div>

          <div className="hr-user-info">
            <div className="hr-avatar">
              {user?.full_name?.charAt(0)?.toUpperCase() || 'H'}
            </div>
            <div>
              <strong>{user?.full_name || 'HR User'}</strong>
              <span>Human Resources</span>
            </div>
          </div>
        </header>

        <div className="hr-content">

          {activeSection === 'dashboard' && (
            <>
              <div className="hr-welcome">
                <div>
                  <h1>Welcome, {user?.full_name || 'HR'}!</h1>
                  <p>Here is your recruitment overview.</p>
                </div>
                <BriefcaseBusiness size={45} />
              </div>

              {error && (
                <p className="hr-error">{error}</p>
              )}

              {loading ? (
                <p className="hr-loading">Loading dashboard data...</p>
              ) : (
                <div className="hr-stats-grid">
                  <div className="hr-stat-card">
                    <Users />
                    <p>Total Applications</p>
                    <h2>{applications.length}</h2>
                  </div>

                  <div className="hr-stat-card">
                    <BriefcaseBusiness />
                    <p>Total Jobs</p>
                    <h2>{jobs.length}</h2>
                  </div>

                  <div className="hr-stat-card">
                    <FileText />
                    <p>Active Jobs</p>
                    <h2>
                      {jobs.filter((job) => job.is_active).length}
                    </h2>
                  </div>

                  <div className="hr-stat-card">
                    <Clock />
                    <p>Pending Applications</p>
                    <h2>
                      {applications.filter(
                        (item) =>
                          item.status?.toLowerCase() === 'applied'
                      ).length}
                    </h2>
                  </div>
                </div>
              )}
            </>
          )}
        {activeSection === 'applications' && (
  <section className="hr-section">
    <h1>Candidate Applications</h1>
    <p>Applications received for your job openings.</p>

    {loading ? (
      <p>Loading applications...</p>
    ) : error ? (
      <p className="hr-error">{error}</p>
    ) : applications.length === 0 ? (
      <p>No applications found.</p>
    ) : (
      <div className="hr-table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Candidate Name</th>
              <th>Email</th>
              <th>Job Title</th>
               <th>ATS Score</th>
                <th>Resume</th>
                 <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((item) => (
              <tr key={item.application_id}>
                <td>{item.candidate_name}</td>
                <td>{item.candidate_email}</td>
                <td>{item.job_title}</td>
                <td>{item.ats_score ?? 0}%</td>
                <td>
  {item.has_resume ? (
    <button
      type="button"
      onClick={() =>
        handleDownloadResume(
          item.resume_id,
          item.resume_file_name
        )
      }
    >
      Download Resume
    </button>
  ) : (
    <span>Not Uploaded</span>
  )}
</td>
                <td>

<select
  className="application-status-select"
  value={item.status}
  onChange={(e) =>
    handleStatusChange(item.application_id, e.target.value)
  }
>
  <option value="Applied">Applied</option>
  <option value="Shortlisted">Shortlisted</option>
  <option value="Interview">Interview</option>
  <option value="Selected">Selected</option>
  <option value="Rejected">Rejected</option>
</select>

               </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
            </section>
        )}

                {activeSection === 'jobs' && (
  <section className="hr-section">
    <h2>Manage Jobs</h2>
    <p>Create and manage job openings for your company.</p>

    <div className="hr-card">
      <h3>Post a New Job</h3>

      <form onSubmit={handleCreateJob}>
       <input
  type="text"
  placeholder="Job Title"
  value={jobTitle}
  onChange={(e) => setJobTitle(e.target.value)}
  required
/>

        <textarea
  placeholder="Job Description"
  value={jobDescription}
  onChange={(e) => setJobDescription(e.target.value)}
  required
/>

        <input
  type="text"
  placeholder="Experience Required"
  value={experienceRequired}
  onChange={(e) => setExperienceRequired(e.target.value)}
  required
/>

      <input
  type="text"
  placeholder="Required Skills (Python, SQL, React)"
  value={requiredSkills}
  onChange={(e) => setRequiredSkills(e.target.value)}
  required
/>
        <button type="submit">
          Post Job
        </button>
        {jobMessage && (
  <p className="job-message">
    {jobMessage}
  </p>
)}
      </form>
    </div>
    <div className="posted-jobs">
  <h3>Posted Jobs</h3>

  {jobs.length === 0 ? (
    <p>No jobs posted yet.</p>
  ) : (
    <div className="posted-jobs-list">
      {jobs.map((job) => (
        <div className="posted-job-card" key={job.id}>
          <h4>{job.title}</h4>

          <p>{job.description}</p>

          <div className="job-details">
            <span>Skills: {job.required_skills}</span>
            <span>Experience: {job.experience_required}</span>
            <span>Type: {job.job_type}</span>
          </div>

          <span className="job-status">
            Active
          </span>
        </div>
      ))}
    </div>
  )}
</div>
  </section>
)}

{activeSection === 'interviews' && (
  <section className="hr-section hr-interviews-section">

    <div className="interview-page-heading">
      <div>
        <h1>Interview Management</h1>
        <p>Schedule and manage candidate interviews.</p>
      </div>
      <CalendarDays size={34} />
    </div>

    <div className="hr-card interview-form-card">
      <h3>Schedule New Interview</h3>

      <form onSubmit={handleScheduleInterview}>

        <label>Select Candidate</label>
        <select
          value={selectedApplication}
          onChange={(e) => setSelectedApplication(e.target.value)}
          required
        >
          <option value="">Choose Candidate</option>

          {applications.map((item) => (
            <option
              key={item.application_id}
              value={item.application_id}
            >
              {item.candidate_name} - {item.job_title}
            </option>
          ))}
        </select>

        <label>Interview Date & Time</label>
        <input
          type="datetime-local"
          value={scheduledAt}
          onChange={(e) => setScheduledAt(e.target.value)}
          required
        />

        <label>Interview Type</label>
        <select
          value={interviewType}
          onChange={(e) => setInterviewType(e.target.value)}
        >
          <option value="Online">Online</option>
          <option value="Offline">Offline</option>
          <option value="Phone">Phone</option>
        </select>

        <label>Meeting Link</label>
        <input
          type="url"
          placeholder="https://meet.google.com/..."
          value={meetingLink}
          onChange={(e) => setMeetingLink(e.target.value)}
        />

        <label>Interview Notes</label>
        <textarea
          placeholder="Enter interview instructions or notes"
          value={interviewNotes}
          onChange={(e) => setInterviewNotes(e.target.value)}
        />

        <button type="submit" disabled={interviewLoading}>
          {interviewLoading ? 'Scheduling...' : 'Schedule Interview'}
        </button>

        {interviewMessage && (
          <p className="job-message">{interviewMessage}</p>
        )}

      </form>
    </div>

    <div className="hr-card scheduled-interviews-card">
      <h3>Scheduled Interviews</h3>

      {interviews.length === 0 ? (
        <p>No interviews scheduled yet.</p>
      ) : (
        <div className="hr-table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Email</th>
                <th>Job</th>
                <th>Date & Time</th>
                <th>Type</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {interviews.map((item) => (
                <tr key={item.interview_id}>
                  <td>{item.candidate_name}</td>
                  <td>{item.candidate_email}</td>
                  <td>{item.job_title}</td>
                  <td>
                    {new Date(item.scheduled_at).toLocaleString()}
                  </td>
                  <td>{item.interview_type}</td>
                  <td>{item.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

  </section>
)}


{activeSection === 'profile' && (
  <section className="hr-section hr-profile-section">

    <div className="profile-page-heading">
      <div>
        <h1>My Profile</h1>
        <p>Manage your account information and profile details.</p>
      </div>
      <UserCircle size={34} />
    </div>

    <div className="hr-profile-card">

      <div className="hr-profile-banner"></div>

      <div className="hr-profile-main">

        <div className="hr-profile-avatar">
          {user?.full_name?.charAt(0)?.toUpperCase() || 'H'}
        </div>

        <div className="hr-profile-identity">
          <h2>{user?.full_name || 'HR User'}</h2>
          <p>Human Resources</p>
        </div>

        <span className={
          user?.is_active
            ? 'hr-profile-status active'
            : 'hr-profile-status inactive'
        }>
          {user?.is_active ? 'Active Account' : 'Inactive Account'}
        </span>

      </div>

      <div className="hr-profile-details">

        <div className="hr-profile-detail">
          <span>FULL NAME</span>
          <strong>{user?.full_name || 'Not available'}</strong>
        </div>

        <div className="hr-profile-detail">
          <span>EMAIL ADDRESS</span>
          <strong>{user?.email || 'Not available'}</strong>
        </div>

        <div className="hr-profile-detail">
          <span>ACCOUNT ROLE</span>
          <strong>{user?.role || 'HR'}</strong>
        </div>

        <div className="hr-profile-detail">
          <span>ACCOUNT STATUS</span>
          <strong>{user?.is_active ? 'Active' : 'Inactive'}</strong>
        </div>

      </div>

    </div>

  </section>
)}


        </div>
      </main>
    </div>
  );
}

export default HRDashboard;