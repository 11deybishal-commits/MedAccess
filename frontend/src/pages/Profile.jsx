import React, { useContext, useEffect, useState } from 'react';
import { User, Mail, Phone, MapPin, Droplets, Save, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { AuthContext } from '../context/AuthContext.jsx';
import { authService } from '../services/authService.js';

const Profile = () => {
  const { updateUser } = useContext(AuthContext);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    bloodGroup: '',
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await authService.getProfile();
      const profileData = response.data.user;
      setFormData({
        name: profileData.name,
        email: profileData.email,
        phone: profileData.phone || '',
        city: profileData.city || '',
        bloodGroup: profileData.bloodGroup || '',
      });
    } catch {
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const response = await authService.updateProfile({
        name: formData.name,
        phone: formData.phone,
        city: formData.city,
        bloodGroup: formData.bloodGroup,
      });
      updateUser(response.data.user);
      toast.success('Profile updated successfully');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F5F7] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#0066FF] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F5F7] pt-24 pb-16 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-[32px] border border-slate-200/70 p-8 shadow-sm">
        <div className="flex items-center gap-4 mb-8 pb-6 border-b border-slate-200/70">
          <div className="w-16 h-16 rounded-2xl bg-[#0066FF] text-white flex items-center justify-center text-2xl font-extrabold font-headline">
            {formData.name.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold font-headline text-[#111315]">{formData.name}</h1>
            <p className="text-xs text-slate-500">{formData.email}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#0066FF]" /> Full Name
            </label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} className="input-field" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#0066FF]" /> Email
            </label>
            <input type="email" value={formData.email} readOnly className="input-field bg-slate-100 text-slate-500" />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#0066FF]" /> Phone
              </label>
              <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+91 98765 43210" className="input-field" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0066FF]" /> City
              </label>
              <input type="text" name="city" value={formData.city} onChange={handleChange} placeholder="New Delhi" className="input-field" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-[#EF233C]" /> Blood Group
            </label>
            <select name="bloodGroup" value={formData.bloodGroup} onChange={handleChange} className="input-field">
              <option value="">Select Blood Group</option>
              {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((group) => (
                <option key={group} value={group}>{group}</option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
