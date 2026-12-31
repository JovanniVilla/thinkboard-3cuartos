import { useState, useEffect, useCallback } from "react";
import api from "./axios";

export const useProjectTypes = () => {
  const [projectTypes, setProjectTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProjectTypes = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get("/project-types");
      setProjectTypes(res.data);
    } catch (err) {
      setError(err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjectTypes();
  }, [fetchProjectTypes]);

  useEffect(() => {
    const handleUpdate = () => {
      fetchProjectTypes({ silent: true });
    };
    window.addEventListener("thinkboard:project-types-updated", handleUpdate);
    return () => {
      window.removeEventListener("thinkboard:project-types-updated", handleUpdate);
    };
  }, [fetchProjectTypes]);

  return { projectTypes, setProjectTypes, loading, error, refetch: fetchProjectTypes };
};
