'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import AnimatedElement from './AnimatedElement';

// All-Access Subscription Price
const SUBSCRIPTION_PRICE = 99;

export default function CTAButton() {
  const [isHovered, setIsHovered] = useState(false);
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();

    // Wait for Clerk to load
    if (!isLoaded) return;
    
    if (!isSignedIn) {
      // User is not signed in, redirect to sign-in page
      const currentPath = window.location.pathname;
      router.push(`/sign-in?redirect_url=${encodeURIComponent(currentPath)}`);
      return;
    }
    router.push('/dashboard');
  };

  return (
    <AnimatedElement
      className="container-narrow"
    >
      <div className="margin-bottom-sm">
        <div className="button-group">
          <button
            onClick={handleClick}
            className="button-primary inline-block"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{ transition: 'all 400ms ease' }}
          >
            <div>
              <div className="button-text-black">
                Get All-Access For Only ${SUBSCRIPTION_PRICE}
              </div>
              <div className="button-text">
                Unlimited Access to ALL Courses • One-Time Payment
              </div>
            </div>
            <div
              className="button-arrow"
              style={{
                transformStyle: 'preserve-3d',
                transition: 'transform 400ms ease',
                transform: isHovered 
                  ? 'translateX(8px) translateY(0px) translateZ(0px)' 
                  : 'translateX(0px) translateY(0px) translateZ(0px)'
              }}
            >
              <Image
                src="/images/button-arrow.svg"
                alt="Button Arrow"
                width={24}
                height={24}
              />
            </div>
          </button>
        </div>
      </div>
      <div className="trusted-group">
        <div className="trusted-icon">
          <Image
            src="/images/trusted.png"
            alt="Trusted partners"
            width={120}
            height={40}
          />
        </div>
        <div>Trusted by 600K+ Contrarians</div>
      </div>
    </AnimatedElement>
  );
}

