# K8s Task Manager (React + Node.js/TypeScript + PostgreSQL)

Kubernetes 上で動作するフルスタック Web アプリ（タスク管理アプリ）のサンプル構成です。

## 構成

- **Frontend** (`frontend/`): React + Vite + TypeScript（Nginx で静的配信し、`/api/` を `backend-service` へプロキシ）
- **Backend** (`backend/`): Node.js + Express + TypeScript（PostgreSQL と連携、`/healthz` と `/readyz` プローブ対応）
- **Database** (`k8s/postgres.yaml`): PostgreSQL 17 + PersistentVolumeClaim（データ永続化）
- **Kubernetes マニフェスト** (`k8s/`): Namespace / ConfigMap / Secret / PVC / Deployment / Service / Kustomize

```
ブラウザ (http://localhost:8080)
  └─▶ frontend-service (NodePort :30080)
        └─▶ frontend Pod (Nginx :8080)
              └─▶ /api/* ─▶ backend-service (ClusterIP :3000)
                              └─▶ backend Pod (Express :3000, replicas: 2)
                                    └─▶ postgres-service (ClusterIP :5432)
                                          └─▶ postgres Pod + PVC (1Gi)
```

## 必要なツール（ローカル実行時）

- Docker（デーモンが起動していること）
- [`kubectl`](https://kubernetes.io/docs/tasks/tools/install-kubectl-linux/)
- [`kind`](https://kind.sigs.k8s.io/docs/user/quick-start/)（ローカル Kubernetes クラスタ）

## クイックスタート（kind）

```bash
chmod +x scripts/deploy-kind.sh
./scripts/deploy-kind.sh
```

デプロイ後、ブラウザで `http://localhost:8080` を開くとアプリを利用できます。
画面右上に、応答したバックエンド Pod 名（`backend-...`）が表示されます。

## よく使う確認コマンド

```bash
# Pod 一覧
kubectl get pods -n tasks-app

# バックエンドのログ確認
kubectl logs -n tasks-app -l app=backend -f

# バックエンドを 3 レプリカにスケール
kubectl scale deployment/backend -n tasks-app --replicas=3

# リソース削除
kubectl delete -k k8s/
# kind クラスタごと削除する場合
kind delete cluster --name tasks-cluster
```
