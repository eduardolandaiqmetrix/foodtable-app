"use client";

import { useState, useCallback, useEffect } from "react";
import { Autocomplete, TextField, CircularProgress } from "@mui/material";

// Extend Window interface for Google Maps
declare global {
  interface Window {
    google: typeof google;
  }
}

export interface AddressDetails {
  address: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
}

interface GooglePlacesAutocompleteProps {
  value: string;
  onChange: (value: string, details?: AddressDetails) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
}

export default function GooglePlacesAutocomplete({
  value,
  onChange,
  label = "Address",
  placeholder = "Start typing to search...",
  required = false,
}: GooglePlacesAutocompleteProps) {
  const [options, setOptions] = useState<
    google.maps.places.AutocompletePrediction[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if (!apiKey || apiKey === "your_google_maps_api_key_here") {
      setLoadError(true);
      return;
    }

    // Check if already loaded
    if (window.google?.maps?.places) {
      setIsLoaded(true);
      return;
    }

    // Check if script is already in the document
    const existingScript = document.querySelector(
      'script[src*="maps.googleapis.com"]',
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => setIsLoaded(true));
      existingScript.addEventListener("error", () => setLoadError(true));
      return;
    }

    // Load the script
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => setIsLoaded(true);
    script.onerror = () => setLoadError(true);
    document.head.appendChild(script);
  }, []);

  const getPlaceDetails = useCallback(
    (placeId: string) => {
      const service = new google.maps.places.PlacesService(
        document.createElement("div"),
      );

      service.getDetails(
        {
          placeId,
          fields: [
            "address_components",
            "formatted_address",
            "geometry",
            "name",
          ],
        },
        (place, status) => {
          if (status === google.maps.places.PlacesServiceStatus.OK && place) {
            const addressDetails: AddressDetails = {
              address: place.formatted_address || "",
            };

            // Extract address components
            if (place.address_components) {
              let streetNumber = "";
              let route = "";

              place.address_components.forEach((component) => {
                const types = component.types;

                if (types.includes("street_number")) {
                  streetNumber = component.long_name;
                } else if (types.includes("route")) {
                  route = component.long_name;
                } else if (types.includes("subpremise")) {
                  addressDetails.addressLine2 = component.long_name;
                } else if (
                  types.includes("locality") ||
                  types.includes("postal_town")
                ) {
                  addressDetails.city = component.long_name;
                } else if (types.includes("administrative_area_level_1")) {
                  addressDetails.state = component.long_name;
                } else if (types.includes("country")) {
                  addressDetails.country = component.long_name;
                } else if (types.includes("postal_code")) {
                  addressDetails.postalCode = component.long_name;
                }
              });

              // Combine street number and route for address line 1
              if (streetNumber || route) {
                addressDetails.addressLine1 = `${streetNumber} ${route}`.trim();
              }
            }

            // Extract latitude and longitude
            if (place.geometry?.location) {
              addressDetails.latitude = place.geometry.location.lat();
              addressDetails.longitude = place.geometry.location.lng();
            }

            onChange(place.formatted_address || "", addressDetails);
          }
        },
      );
    },
    [onChange],
  );

  const handleInputChange = useCallback(
    async (event: any, newValue: string) => {
      onChange(newValue);

      if (!newValue || !isLoaded || loadError) {
        setOptions([]);
        return;
      }

      setLoading(true);

      try {
        const service = new google.maps.places.AutocompleteService();
        const request: google.maps.places.AutocompletionRequest = {
          input: newValue,
        };

        service.getPlacePredictions(request, (predictions, status) => {
          setLoading(false);
          if (
            status === google.maps.places.PlacesServiceStatus.OK &&
            predictions
          ) {
            setOptions(predictions);
          } else {
            setOptions([]);
          }
        });
      } catch (error) {
        console.error("Error fetching place predictions:", error);
        setLoading(false);
        setOptions([]);
      }
    },
    [onChange, isLoaded, loadError],
  );

  // Fallback to regular text field if API fails or not configured
  if (loadError || !isLoaded) {
    return (
      <TextField
        label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        fullWidth
        helperText={
          loadError
            ? "Google Places autocomplete unavailable. Please enter address manually."
            : "Loading address autocomplete..."
        }
      />
    );
  }

  return (
    <Autocomplete
      freeSolo
      options={options}
      getOptionLabel={(option) => {
        if (typeof option === "string") return option;
        return option.description;
      }}
      value={value}
      onInputChange={handleInputChange}
      onChange={(event, newValue) => {
        if (typeof newValue === "string") {
          onChange(newValue);
        } else if (newValue) {
          // Get detailed information when user selects a place
          getPlaceDetails(newValue.place_id);
        }
      }}
      loading={loading}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={placeholder}
          required={required}
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading ? <CircularProgress size={20} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
}
