"use client";

import { useEffect } from "react";
import Button from "@/components/ui/Button";

const TermsAndConditions = ({ onAccept }) => {
  useEffect(() => {
    // Prevent body scroll when modal is open
    document.body.style.overflow = "hidden";
    
    // Add animation styles
    const style = document.createElement('style');
    style.textContent = `
      @keyframes fade-in {
        from {
          opacity: 0;
          transform: scale(0.9) translateY(-10px);
        }
        to {
          opacity: 1;
          transform: scale(1) translateY(0);
        }
      }
      .animate-fade-in {
        animation: fade-in 0.3s ease-out;
      }
    `;
    document.head.appendChild(style);
    
    return () => {
      document.body.style.overflow = "unset";
      document.head.removeChild(style);
    };
  }, []);

  const handleAccept = () => {
    localStorage.setItem("cardinet_terms_accepted", "true");
    onAccept();
  };

  return (
    <div className="fixed inset-0 z-[10002] flex items-center justify-center p-4" style={{ background: 'rgba(0, 0, 0, 0.5)' }}>
      {/* Modal content */}
      <div className="relative bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col border-2 border-yellow-400 animate-fade-in">
        {/* Header */}
        <div className="bg-gradient-to-r from-yellow-400 to-yellow-300 px-6 py-4 rounded-t-lg border-b border-yellow-500">
          <h2 className="text-xl font-bold text-black">CardiNet Terms and Conditions</h2>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 text-black">
          <div className="space-y-4 text-sm leading-relaxed">
            <p>
              Welcome to CardiNet, a social and community platform tailored for Mapúa University students, designed to foster connection, discovery, and collaboration. By creating an account or using this website, you agree to comply with and be bound by the following Terms and Conditions.
            </p>
            
            <p>
              CardiNet is intended exclusively for members of the Mapúa University community, and users must verify their identity using their official university email or credentials. You agree to use the platform responsibly and respectfully, refraining from posting or sharing any false, misleading, offensive, or harmful content.
            </p>
            
            <p>
              Any form of harassment, bullying, discrimination, or impersonation of others is strictly prohibited. You are responsible for maintaining the confidentiality of your account and for all activities conducted under it.
            </p>
            
            <p>
              CardiNet and its administrators will not be liable for any damages, data loss, or unauthorized access that may occur through your use of the platform. Continued use of CardiNet signifies your acknowledgment and acceptance of any future changes to these Terms and Conditions, which may be updated periodically.
            </p>
            
            <p>
              If you do not agree with any part of these Terms, please discontinue using the website.
            </p>
            
            <p className="font-semibold">
              By clicking &ldquo;I Agree&rdquo;, you acknowledge that you have read, understood, and accepted the Terms and Conditions governing your use of CardiNet.
            </p>
          </div>
        </div>
        
        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 rounded-b-lg border-t border-gray-200">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleAccept}
            className="text-base font-semibold"
          >
            I Agree
          </Button>
        </div>
      </div>
    </div>
  );
};

export default TermsAndConditions;