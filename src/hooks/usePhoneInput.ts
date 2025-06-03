
import { useState } from 'react';
import { countryCodes } from '@/data/countryCodes';

export const usePhoneInput = (onChange: (value: string) => void) => {
  const [countryCode, setCountryCode] = useState('+1');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [open, setOpen] = useState(false);

  const handleCountryCodeChange = (newCountryCode: string) => {
    setCountryCode(newCountryCode);
    onChange(`${newCountryCode} ${phoneNumber}`);
  };

  const handlePhoneNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPhoneNumber = e.target.value;
    setPhoneNumber(newPhoneNumber);
    onChange(`${countryCode} ${newPhoneNumber}`);
  };

  const selectedCountry = countryCodes.find(country => country.code === countryCode);

  return {
    countryCode,
    phoneNumber,
    open,
    setOpen,
    selectedCountry,
    handleCountryCodeChange,
    handlePhoneNumberChange,
    countryCodes
  };
};
