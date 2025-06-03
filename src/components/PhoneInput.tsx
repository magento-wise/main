
import { Input } from '@/components/ui/input';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePhoneInput } from '@/hooks/usePhoneInput';

interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
}

const PhoneInput = ({ value, onChange, className, placeholder }: PhoneInputProps) => {
  const {
    countryCode,
    phoneNumber,
    open,
    setOpen,
    selectedCountry,
    handleCountryCodeChange,
    handlePhoneNumberChange,
    countryCodes
  } = usePhoneInput(onChange);

  return (
    <div className="flex space-x-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-32 justify-between bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            {selectedCountry ? (
              <span className="flex items-center space-x-1">
                <span>{selectedCountry.flag}</span>
                <span>{selectedCountry.code}</span>
              </span>
            ) : (
              "Select..."
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0 bg-gray-900 border-gray-700">
          <Command className="bg-gray-900">
            <CommandInput 
              placeholder="Search country code... (e.g. 97, Israel, IL)" 
              className="text-white bg-gray-900 border-gray-700"
            />
            <CommandList className="max-h-60">
              <CommandEmpty className="text-gray-400 py-6 text-center text-sm">
                No country found.
              </CommandEmpty>
              <CommandGroup>
                {countryCodes.map((country) => (
                  <CommandItem
                    key={country.code}
                    value={`${country.code} ${country.country} ${country.code.replace('+', '')}`}
                    onSelect={() => {
                      handleCountryCodeChange(country.code);
                      setOpen(false);
                    }}
                    className="text-white hover:bg-gray-800 cursor-pointer"
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        countryCode === country.code ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span className="flex items-center space-x-2">
                      <span>{country.flag}</span>
                      <span>{country.code}</span>
                      <span className="text-xs text-gray-400">({country.country})</span>
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <Input
        value={phoneNumber}
        onChange={handlePhoneNumberChange}
        className={className}
        placeholder={placeholder || "Enter phone number"}
      />
    </div>
  );
};

export default PhoneInput;
