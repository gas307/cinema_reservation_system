import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api/identity.api';
import { extractErrorMessage } from '../api/client';
import { validateEmail, validatePassword, validateName } from '../utils/validation';
import FormField from '../components/shared/FormField';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import toast from 'react-hot-toast';

interface FieldErrors {
  email?: string;
  password?: string;
  firstName?: string;
  lastName?: string;
}

export default function RegisterPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    const emailErr = validateEmail(email);
    if (emailErr) errors.email = emailErr;
    const passwordErr = validatePassword(password);
    if (passwordErr) errors.password = passwordErr;
    const firstNameErr = validateName(firstName);
    if (firstNameErr) errors.firstName = firstNameErr;
    const lastNameErr = validateName(lastName);
    if (lastNameErr) errors.lastName = lastNameErr;
    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    setLoading(true);
    try {
      await register({ email, password, firstName, lastName });
      toast.success('Account created! Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-md p-8">
        <h1 className="text-2xl font-bold text-center mb-6">Create Account</h1>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            label="First Name"
            type="text"
            value={firstName}
            onChange={setFirstName}
            error={fieldErrors.firstName}
            placeholder="Alice"
          />

          <FormField
            label="Last Name"
            type="text"
            value={lastName}
            onChange={setLastName}
            error={fieldErrors.lastName}
            placeholder="Smith"
          />

          <FormField
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            error={fieldErrors.email}
            placeholder="you@example.com"
          />

          <FormField
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            error={fieldErrors.password}
            placeholder="Min 8 chars, uppercase, lowercase, digit, special"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {loading ? <LoadingSpinner /> : 'Create Account'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
