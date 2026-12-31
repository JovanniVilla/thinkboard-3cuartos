import { useState, useEffect, useCallback } from "react";
import api from "./axios";
import toast from "react-hot-toast";

export const useProjects = ({ archived = false } = {}) => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(
        archived ? "/projects?archived=true" : "/projects"
      );
      setProjects(res.data);
    } catch (error) {
      console.error("Error fetching projects", error);
      toast.error("Error al cargar los proyectos");
    } finally {
      setLoading(false);
    }
  }, [archived]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { projects, setProjects, loading, refetch };
};
