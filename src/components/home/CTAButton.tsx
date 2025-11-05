'use client';

import { useState } from 'react';
import Image from 'next/image';
import AnimatedElement from './AnimatedElement';

// All-Access Subscription Price
const SUBSCRIPTION_PRICE = 99;

export default function CTAButton() {
  const [isHovered, setIsHovered] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    // Add your custom action here (e.g., scroll to form, open modal, etc.)
    console.log('CTA button clicked');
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

