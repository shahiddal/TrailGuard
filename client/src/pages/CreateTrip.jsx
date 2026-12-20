import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createTrip } from "../api/tripApi";

import AppShell from "../components/AppShell";
import Icon from "../components/Icon";
import PhotoHero from "../components/PhotoHero";
import TripForm from "../components/TripForm";
import TripTips from "../components/TripTips";
import { cardClass } from "../components/ui/styles";
import { HERO_IMAGES } from "../utils/tripImages";

function CreateTrip() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: "",
    destination: "",
    description: "",
    startDate: "",
    endDate: "",
    difficulty: "Moderate",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const title = formData.title.trim();
    const destination = formData.destination.trim();

    if (title.length < 3) {
      setError("Trip title must be at least 3 characters");
      return;
    }

    if (title.length > 100) {
      setError("Trip title cannot exceed 100 characters");
      return;
    }

    if (!destination) {
      setError("Destination is required");
      return;
    }

    if (destination.length > 150) {
      setError("Destination cannot exceed 150 characters");
      return;
    }

    if (!formData.startDate || !formData.endDate) {
      setError("Please select both start and end dates");
      return;
    }

    if (formData.endDate < formData.startDate) {
      setError("End date cannot be before start date");
      return;
    }

    try {
      setLoading(true);

      const tripData = {
        ...formData,
        title,
        destination,
        description: formData.description.trim(),
      };

      await createTrip(tripData);

      navigate("/trips");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to create trip"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <PhotoHero
        image={HERO_IMAGES.home}
        priority
        rounded
        className="px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-9"
      >
        <div className="max-w-3xl">
          <Link
            to="/trips"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/20 px-3.5 py-2 text-sm font-semibold text-white/90 backdrop-blur-sm transition hover:bg-black/35"
          >
            <Icon name="arrow-left" className="h-4 w-4" />
            Back to My Trips
          </Link>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm">
            <Icon name="compass" className="h-4 w-4" />
            New adventure
          </p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Create Hiking Trip
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base sm:leading-7">
            Add the basics now. You can build your packing checklist and weather notes after saving.
          </p>
        </div>
      </PhotoHero>

      <div className="mt-6 grid gap-6 lg:mt-8 lg:grid-cols-3 lg:items-start">
        <section className={`${cardClass} overflow-hidden shadow-lift transition-shadow duration-300 hover:shadow-lift lg:col-span-2`}>
          <div className="flex items-center gap-3 border-b border-line bg-surface-muted/45 px-5 py-4 sm:px-8">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
              <Icon name="map" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-ink">
                Trip essentials
              </p>
              <h2 className="mt-1 text-lg font-bold text-ink sm:text-xl">
                Set up your adventure
              </h2>
            </div>
          </div>
          <div className="p-5 sm:p-8">
            <TripForm
              formData={formData}
              onChange={handleChange}
              onSubmit={handleSubmit}
              error={error}
              submitting={loading}
              submitLabel="Create Trip"
              submittingLabel="Creating Trip..."
              onCancel={() => navigate("/trips")}
            />
          </div>
        </section>

        <TripTips />
      </div>
    </AppShell>
  );
}

export default CreateTrip;
