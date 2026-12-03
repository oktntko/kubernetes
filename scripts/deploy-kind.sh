#!/usr/bin/env bash
set -euo pipefail

CLUSTER_NAME="tasks-cluster"

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: docker が見つかりません。" >&2
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "Error: Docker デーモンに接続できません。Docker を起動してください。" >&2
  exit 1
fi

if ! command -v kind >/dev/null 2>&1; then
  echo "Error: kind が見つかりません。https://kind.sigs.k8s.io/ からインストールしてください。" >&2
  exit 1
fi

if ! command -v kubectl >/dev/null 2>&1; then
  echo "Error: kubectl が見つかりません。インストールしてください。" >&2
  exit 1
fi

if ! kind get clusters | grep -qx "${CLUSTER_NAME}"; then
  echo ">>> kind クラスタ '${CLUSTER_NAME}' を作成します..."
  kind create cluster --name "${CLUSTER_NAME}" --config kind-config.yaml
else
  echo ">>> kind クラスタ '${CLUSTER_NAME}' は既に存在します。"
fi

echo ">>> Docker イメージをビルドします..."
docker build -t k8s-tasks-backend:latest ./backend
docker build -t k8s-tasks-frontend:latest ./frontend

echo ">>> kind クラスタへイメージをロードします..."
kind load docker-image k8s-tasks-backend:latest --name "${CLUSTER_NAME}"
kind load docker-image k8s-tasks-frontend:latest --name "${CLUSTER_NAME}"

echo ">>> Kubernetes マニフェストを適用します..."
kubectl apply -k k8s/

echo ">>> Pod の起動を待機します..."
kubectl rollout status deployment/postgres -n tasks-app --timeout=120s
kubectl rollout status deployment/backend -n tasks-app --timeout=120s
kubectl rollout status deployment/frontend -n tasks-app --timeout=120s

echo ""
echo "デプロイ完了！ブラウザで http://localhost:8080 にアクセスしてください。"
