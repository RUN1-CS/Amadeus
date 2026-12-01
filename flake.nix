{
  description = "Amadeus Kubernetes development environment";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs =
    { self, nixpkgs }:
    let
      system = "x86_64-linux";
      pkgs = import nixpkgs { inherit system; };
    in
    {
      devShells.${system}.default = pkgs.mkShell {
        packages = with pkgs; [
          kubectl
          k9s
          k3d
          kubernetes-helm
          docker
          jq
          yq
        ];

        shellHook = ''
          echo "Amadeus Kubernetes Development Environment"
          echo "-------------------------------------------"

          if command -v docker >/dev/null && docker info >/dev/null 2>&1; then
            echo "[OK] Docker is available"
          else
            echo "[WARN] Docker daemon is unavailable"
          fi

          if kubectl cluster-info >/dev/null 2>&1; then
            echo "[OK] Kubernetes cluster is reachable"
          else
            echo "[INFO] No Kubernetes cluster detected"
          fi

          echo ""
          echo "Commands:"
          echo "  k3d cluster create amadeus"
          echo "  kubectl apply -f kubernetes/"
          echo "  k9s"
        '';
      };
    };
}
