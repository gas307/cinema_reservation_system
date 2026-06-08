import { useEffect, useState, FormEvent } from 'react';
import toast from 'react-hot-toast';
import { getProfile, updateProfile, changePassword } from '../api/identity.api';
import { extractErrorMessage } from '../api/client';
import { useAuthStore } from '../stores/auth.store';
import { validateName, validatePassword } from '../utils/validation';
import type { ProfileResponse } from '../types/identity.types';
import FormField from '../components/shared/FormField';
import LoadingSkeleton from '../components/shared/LoadingSkeleton';

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit profile state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [firstNameError, setFirstNameError] = useState<string | null>(null);
  const [lastNameError, setLastNameError] = useState<string | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordError, setNewPasswordError] = useState<string | null>(null);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const { setProfile: setStoreProfile } = useAuthStore();

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getProfile();
        setProfile(data);
        setFirstName(data.firstName);
        setLastName(data.lastName);
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setProfileError(null);

    const fnError = validateName(firstName);
    const lnError = validateName(lastName);
    setFirstNameError(fnError);
    setLastNameError(lnError);

    if (fnError || lnError) return;

    setProfileSaving(true);
    try {
      await updateProfile({ firstName: firstName.trim(), lastName: lastName.trim() });
      toast.success('Profile updated.');
      setStoreProfile({ firstName: firstName.trim(), lastName: lastName.trim(), email: profile?.email || '' });
      setProfile((prev) => prev ? { ...prev, firstName: firstName.trim(), lastName: lastName.trim() } : prev);
    } catch (err) {
      setProfileError(extractErrorMessage(err));
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    const pwError = validatePassword(newPassword);
    setNewPasswordError(pwError);
    if (pwError) return;

    if (!currentPassword) {
      setPasswordError('Current password is required.');
      return;
    }

    setPasswordSaving(true);
    try {
      await changePassword({ currentPassword, newPassword });
      toast.success('Password changed.');
      setCurrentPassword('');
      setNewPassword('');
      setNewPasswordError(null);
    } catch (err) {
      setPasswordError(extractErrorMessage(err));
    } finally {
      setPasswordSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-xl mx-auto p-4 space-y-4">
        <LoadingSkeleton />
        <LoadingSkeleton />
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="max-w-xl mx-auto p-4">
        <p className="text-red-600 text-center py-8">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Profile</h1>

      {/* Read-only info */}
      {profile && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Email:</span>
              <span className="text-gray-900 font-medium">{profile.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Role:</span>
              <span className="text-gray-900 font-medium">{profile.role}</span>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Edit Profile</h2>
        <form onSubmit={handleProfileSubmit}>
          <FormField
            label="First Name"
            value={firstName}
            onChange={(val) => {
              setFirstName(val);
              setFirstNameError(null);
            }}
            error={firstNameError}
          />
          <FormField
            label="Last Name"
            value={lastName}
            onChange={(val) => {
              setLastName(val);
              setLastNameError(null);
            }}
            error={lastNameError}
          />
          {profileError && (
            <p className="text-sm text-red-600 mb-3">{profileError}</p>
          )}
          <button
            type="submit"
            disabled={profileSaving}
            className="w-full px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            {profileSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Change Password */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Change Password</h2>
        <form onSubmit={handlePasswordSubmit}>
          <FormField
            label="Current Password"
            type="password"
            value={currentPassword}
            onChange={(val) => setCurrentPassword(val)}
          />
          <FormField
            label="New Password"
            type="password"
            value={newPassword}
            onChange={(val) => {
              setNewPassword(val);
              setNewPasswordError(null);
            }}
            error={newPasswordError}
          />
          {passwordError && (
            <p className="text-sm text-red-600 mb-3">{passwordError}</p>
          )}
          <button
            type="submit"
            disabled={passwordSaving}
            className="w-full px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            {passwordSaving ? 'Changing...' : 'Change Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
