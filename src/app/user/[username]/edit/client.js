"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FaCalendarAlt, FaSave, FaTimes } from "react-icons/fa";
import { formatDate } from "@/lib/utils";
import Button from "@/components/ui/Button";
import ProfileImageUpload from "@/components/user/ProfileImageUpload";
import { useAuth } from "@/components/auth/AuthContext";

export default function EditProfileClient({ user, params }) {
  const { username } = params;
  const { user: currentUser, updateUser } = useAuth();
  const router = useRouter();

  const [formData, setFormData] = useState({
    username: user.username,
    email: user.email,
    birthday: user.birthday
      ? new Date(user.birthday).toISOString().split("T")[0]
      : "",
    phoneNumber: user.phoneNumber || "",
  });

  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [generalError, setGeneralError] = useState("");

  useEffect(() => {
    // Check if user is authorized to edit this profile
    // Compare user IDs to handle cases where username might have changed
    if (!currentUser || currentUser.id !== user.id) {
      router.push(`/user/${username}`);
      return;
    }
  }, [currentUser, user.id, username, router]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Username validation
    if (!formData.username.trim()) {
      newErrors.username = "Username is required";
    } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
      newErrors.username =
        "Username can only contain letters, numbers, and underscores";
    } else if (formData.username.length < 3) {
      newErrors.username = "Username must be at least 3 characters long";
    } else if (formData.username.length > 20) {
      newErrors.username = "Username must be less than 20 characters long";
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Birthday validation
    if (formData.birthday) {
      const birthday = new Date(formData.birthday);
      const now = new Date();
      const minAge = new Date(
        now.getFullYear() - 13,
        now.getMonth(),
        now.getDate()
      );

      if (isNaN(birthday.getTime())) {
        newErrors.birthday = "Please enter a valid date";
      } else if (birthday > now) {
        newErrors.birthday = "Birthday cannot be in the future";
      } else if (birthday > minAge) {
        newErrors.birthday = "You must be at least 13 years old";
      }
    }

    // Phone validation (optional but if provided, must be valid)
    if (
      formData.phoneNumber &&
      !/^[\d\s\-\+\(\)]+$/.test(formData.phoneNumber)
    ) {
      newErrors.phoneNumber = "Please enter a valid phone number";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    setGeneralError("");

    try {
      // Use currentUser.username for API call to ensure we're using the current username
      const response = await fetch(`/api/users/${currentUser.username}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.error) {
          setGeneralError(data.error);
        } else {
          setGeneralError("Failed to update profile");
        }
        return;
      }

      // Update user data in AuthContext and localStorage
      if (data.user) {
        const updatedUserData = {
          id: data.user.id,
          username: data.user.username,
          email: data.user.email,
        };

        // Update auth context (which also updates localStorage)
        updateUser(updatedUserData);

        // Redirect immediately to the updated username URL
        router.push(`/user/${data.user.username}`);
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      setGeneralError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    router.push(`/user/${currentUser.username}`);
  };

  if (!currentUser || currentUser.id !== user.id) {
    return (
      <div className="flex justify-center items-center py-20">
        <Button isLoading>Loading...</Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Profile header - exactly same as main profile page */}
      <div className="bg-white rounded-md shadow-sm p-6 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <ProfileImageUpload username={currentUser.username} />
            <div className="">
              <h1 className="text-2xl font-bold">{currentUser.username}</h1>
              <div className="flex items-center text-gray-500 text-sm mt-1">
                <FaCalendarAlt className="mr-1" />
                <span>Account created {formatDate(user.createdAt)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Form - white square like main page content */}
      <div className="bg-white rounded-md shadow-sm p-6">
        {generalError && (
          <div className="mb-6 p-4 bg-red-100 border-l-4 border-red-600 rounded-lg flex items-center shadow-md animate-[fadeIn_0.3s_ease-in-out]">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6 text-red-600 mr-3 flex-shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span className="text-red-700 font-medium">{generalError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Username */}
          <div>
            <label
              htmlFor="username"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Username
            </label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleInputChange}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.username ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="Enter username"
            />
            {errors.username && (
              <p className="mt-1 text-sm text-red-600">{errors.username}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Email
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.email ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="Enter email"
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">{errors.email}</p>
            )}
          </div>

          {/* Birthday */}
          <div>
            <label
              htmlFor="birthday"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Birthday
            </label>
            <input
              type="date"
              id="birthday"
              name="birthday"
              value={formData.birthday}
              onChange={handleInputChange}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.birthday ? "border-red-500" : "border-gray-300"
              }`}
            />
            {errors.birthday && (
              <p className="mt-1 text-sm text-red-600">{errors.birthday}</p>
            )}
            <p className="mt-1 text-sm text-gray-500">
              Your birthday will not be publicly displayed
            </p>
          </div>

          {/* Phone Number */}
          <div>
            <label
              htmlFor="phoneNumber"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Phone Number
            </label>
            <input
              type="tel"
              id="phoneNumber"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleInputChange}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.phoneNumber ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="Enter phone number (optional)"
            />
            {errors.phoneNumber && (
              <p className="mt-1 text-sm text-red-600">{errors.phoneNumber}</p>
            )}
            <p className="mt-1 text-sm text-gray-500">
              Your phone number will not be publicly displayed
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-4">
            <Button
              type="submit"
              isLoading={isLoading}
              icon={<FaSave />}
              disabled={isLoading}
            >
              Save Changes
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={handleCancel}
              icon={<FaTimes />}
              disabled={isLoading}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
